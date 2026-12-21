import {
  patternName,
  chooseLanguage,
  language,
  setLanguage,
  t,
  number,
  errorText,
  pitch,
  keyName,
  pieceTitle,
  workName,
  composerName,
  explanation,
} from './i18n.mjs'
import { staff } from './staff.mjs'
import { indexSongs, materialize, songView } from './songs.mjs'
import { models, readPack, pack } from './music.mjs'
import {
  newStats, levelFor, maxLevel, skillLimit, gapCount, record, pick, puzzle,
  modeFromURL, modeURL, practiceMode, riepel, carolsEnabled,
} from './game.mjs'
import { pause, audition, setPlayer, refreshPlayer } from './player.mjs'
import { icon } from './icons.mjs'
import {
  classroomEnabled, classroomURL, repertoireGroups, classroomSetURL, classroomSet, slideDestination,
  classroomDisplay, prepareReveal, watchClassroom,
} from './classroom.mjs'

const $ = (id) => document.getElementById(id)
const esc = (text) =>
  String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
// Keep the initial English labels separate from the icons added later.
const labelsToTranslate = []
for (const el of document.querySelectorAll('[data-i18n]')) {
  const text = el.firstChild
  const label = text.textContent.trim()
  labelsToTranslate.push(() => (text.textContent = t(label)))
}
for (const attribute of ['aria-label', 'title', 'content']) {
  const selector = attribute === 'content' ? 'meta[name="description"]' : '[' + attribute + ']'
  for (const el of document.querySelectorAll(selector)) {
    const label = el.getAttribute(attribute)
    labelsToTranslate.push(() => el.setAttribute(attribute, t(label)))
  }
}
function pageLabels() {
  document.documentElement.lang = language
  $('university').href = language === 'de' ? 'https://muk.ac.at/' : 'https://muk.ac.at/en/'
  for (const translate of labelsToTranslate) translate()
  for (const btn of document.querySelectorAll('[data-lang]'))
    btn.setAttribute('aria-pressed', btn.dataset.lang === language)
}
const read = (key, fallback) => {
  try {
    return (
      JSON.parse(localStorage.getItem('gradus1.' + key) ?? localStorage.getItem('stufen1.' + key)) ?? fallback
    )
  } catch {
    return fallback
  }
}
function save(key, value) {
  try {
    localStorage.setItem('gradus1.' + key, JSON.stringify(value))
  } catch {
    $('error').hidden = false
    $('error').textContent = t('Local storage is unavailable. Progress will last until you close this tab.')
  }
}
const initialURL = new URL(location.href)
const classroom = classroomEnabled(initialURL)
setLanguage(chooseLanguage(initialURL.searchParams.get('lang'), read('language', null), navigator.language))
pageLabels()
if (classroom) {
  // Reuse the player's labels, playback highlighting and chord buttons without showing the game.
  document.body.classList.add('presenting')
  $('caption').append($('title'), $('composer'), ' · ', $('details'))
  $('classroom').append($('sequence'), $('audioError'))
} else {
  for (const el of document.querySelectorAll('header, #practice, footer')) el.hidden = false
}
const layoutSlide = classroom && watchClassroom($('sequence'))
let stepReveal
let slides = []
let slideIndex = 0
const settings = read('settings', { notation: 'roman', difficulty: '0', names: true })
const stats = read('stats', newStats())
const roundSize = 5
let calendar
let sessionSize = roundSize
let singleDoor = false
const levels = ['Adaptive', 'Foundation', 'Intermediate', 'Advanced', 'Full analysis']
const modeLabel = { chord: 'Missing chords', model: 'Patterns' }
const labels = { roman: 'Roman numerals', function: 'Functions', figures: 'Figured bass' }
const modal = $('modal')
let library,
  pieces,
  current,
  q,
  mode = modeFromURL(initialURL),
  results = [],
  hinted,
  guessed,
  view,
  review = [],
  imported = []
let finished = false
const level = () => levelFor(stats, mode, settings.difficulty)
const setting = () => Math.min(maxLevel[mode], Number(settings.difficulty))

let collection = 'classical',
  catalogue,
  loadingSongs,
  generation = 0
let groups = {}
const groupNames = {
  all: 'All collections',
  classical: 'Classical mix',
  carols: 'Christmas songs',
  riepel: 'Riepel',
  patterns: 'Pattern studies',
  expansion: 'Classical expansion',
  bach: 'Bach chorales',
  satb: 'Bach · Coursework-G',
  recordings: 'YouTube excerpts',
  romantic: 'Romantic listening',
  hooktheory: 'HookTheory',
  imported: 'My imports',
  song: 'Selected song',
}
const fetchData = async (name) => {
  const response = await fetch('./data/' + name + '.json')
  if (!response.ok) throw Error(t('Could not load {file}', { file: name }))
  return response.json()
}
function songsReady() {
  loadingSongs ??= Promise.all([fetchData('sheetsage'), fetchData('song-index')])
    .then(([rows, links]) => {
      catalogue = indexSongs(groups.expansion, rows, links)
      groups.hooktheory = catalogue.available
      return catalogue
    })
    .catch((error) => {
      loadingSongs = null
      throw error
    })
  return loadingSongs
}
function practiceGroup(group, first, requested = mode) {
  collection = group
  pieces = groups[group]
  mode = practiceMode(requested, pieces, first)
  const url = modeURL(location.href, mode)
  if (url.href !== location.href) history.replaceState(null, '', url)
  reset(first)
}
function chooseCollection() {
  const sets = [
    'classical', 'riepel', 'patterns', 'expansion', 'bach',
    'satb', 'recordings', 'romantic', 'hooktheory', 'imported', 'carols',
  ]
  const descriptions = [
    'Classical repertoire and studies',
    'Monte, Fonte, Ponte',
    'Corelli, Mozart and Beethoven · score and reduction',
    '20 selected Sheet Sage passages',
    '100 BCMH reductions and 12 complete voice excerpts',
    'All four voices with passing notes',
    'Classical and Romantic performances',
    'Mixture, altered chords and modulations',
    'The searchable Sheet Sage collection',
    'Packs opened in this tab',
    'Melody with piano accompaniment',
  ]
  dialog(
    t('Practice collection'),
    '<div class="sets">' +
      sets
        .map((key, i) => {
          const count = groups[key]?.length ?? (key === 'hooktheory' ? 16351 : 0)
          return !count
            ? ''
            : '<button data-set="' +
                key +
                '" class="row ' +
                (key === collection ? 'selected' : '') +
                '"><span><b>' +
                t(groupNames[key]) +
                '</b><small>' +
                t(descriptions[i]) +
                '</small></span><span>' +
                number(count) +
                '</span></button>'
        })
        .join('') +
      '</div><a id="openSearch" href="#songs">' +
      icon('search') +
      ' ' +
      t('Search by title or artist') +
      '</a>',
  )
  $('openSearch').onclick = () => modal.close()
  for (const b of modal.querySelectorAll('[data-set]'))
    b.onclick = () => {
      modal.close()
      if (['riepel', 'patterns'].includes(b.dataset.set))
        history.replaceState(null, '', modeURL(location.href, 'model'))
      const hash = '#practice/' + b.dataset.set
      if (location.hash === hash) route()
      else location.hash = hash
    }
}
$('collection').onclick = chooseCollection
function closeVideo() {
  $('video').hidden = true
  $('video').replaceChildren()
  recordingLabel()
}
function recordingLabel() {
  $('performance').innerHTML = $('video').hidden
    ? icon('play', 11) + ' ' + t('Recording')
    : t('Close recording')
}
function performancePlayer(r, autoplay = true) {
  return `<iframe title="${t(
    'Performance on YouTube',
  )}" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; fullscreen" src="https://www.youtube-nocookie.com/embed/${
    r.youtube
  }?autoplay=${Number(autoplay)}&amp;start=${r.start}&amp;end=${
    r.end
  }&amp;hl=${language}&amp;playsinline=1&amp;rel=0"></iframe>`
}
function listen(autoplay = true) {
  if (!$('video').hidden) {
    closeVideo()
    return
  }
  pause(true)
  const r = current.recording
  $('video').hidden = false
  $('video').innerHTML = performancePlayer(r, autoplay) + '<div id="videoActions"></div>'
  videoActions()
}
function videoActions() {
  const r = current.recording
  $('video').querySelector('iframe').title = t('Performance on YouTube')
  $('videoActions').innerHTML = `<div class="eyebrow">${t('Original recording')}</div><h3>${esc(r.by)}</h3>
    <p>${r.start}–${r.end} ${t('seconds')} · ${t('{n}s excerpt', { n: r.end - r.start })}</p>
    <button class="plain" id="replayVideo">${icon('repeat', 16)} ${t('Replay excerpt')}</button>
    <button class="plain" id="usePiano">${icon('music', 16)} ${t('Play piano version')}</button>
    <button class="plain" id="closeVideo">${icon('close', 16)} ${t('Close')}</button>
    <p><a target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=${r.youtube}&amp;t=${
      r.start
    }s">${t('Open on YouTube')} ${icon('external', 14)}</a></p>`
  recordingLabel()
  $('closeVideo').onclick = closeVideo
  $('usePiano').onclick = () => {
    $('play').click()
    $('play').focus()
  }
  $('replayVideo').onclick = () => {
    closeVideo()
    listen()
  }
}
$('play').addEventListener('click', closeVideo)
$('seek').addEventListener('input', closeVideo)

for (const el of document.querySelectorAll('[data-icon]'))
  el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon))
$('skip').insertAdjacentHTML('beforeend', icon('skip', 16))
$('notationLabel').insertAdjacentHTML('beforeend', icon('down', 15))
function counters() {
  $('collection').innerHTML = icon('books', 17) + t(groupNames[collection]) + icon('down', 15)
  $('collection').title = t('Choose practice collection') + ' · ' + t(groupNames[collection])
  $('xp').innerHTML = icon('star', 21) + stats.xp + ' XP'
  $('streak').innerHTML = icon('flame', 21) + stats.streak
  $('streak').setAttribute('aria-label', t('{n} correct in a row', { n: stats.streak }))
  const position = Math.min(sessionSize, results.length + (finished ? 0 : 1))
  $('step').innerHTML =
    `<span><span class="stepLabel">${t('Puzzle')} </span><b>${position}</b> ${t(
      'of',
    )} ${sessionSize}</span><div class="meter">` +
    Array.from(
      { length: sessionSize },
      (_, i) =>
        '<i class="' +
        (i < results.length
          ? results[i].correct
            ? 'won'
            : 'missed'
          : i === results.length
            ? 'current'
            : '') +
        '"></i>',
    ).join('') +
    '</div>'
  $('difficulty').innerHTML = icon('adaptive', 16) + t(levels[setting()]) + icon('down', 15)
  $('difficulty').title = t('Difficulty') + ' · ' + t(levels[level()])
  document
    .querySelectorAll('[data-mode]')
    .forEach((btn) => btn.setAttribute('aria-pressed', mode === btn.dataset.mode))
}

function begin(piece) {
  closeVideo()
  $('summary').hidden = true
  $('game').hidden = false
  const retry = review.shift()
  const fresh =
    collection === 'classical' &&
    !stats.total &&
    !results.length &&
    !piece &&
    mode === 'chord' &&
    level() === 1
  current =
    piece ||
    (retry && pieces.find((p) => p.id === retry.id)) ||
    (fresh
      ? library[0]
      : pick(
          pieces,
          mode,
          level(),
          stats.history,
          stats.history.slice(0, 4).map((h) => h.id),
        ))
  current = materialize(current)
  if (collection === 'carols') calendar.reveal(current.id)
  if (collection === 'song' && location.hash.startsWith('#song/'))
    history.replaceState(null, '', '#song/' + current.id)
  const prefix = '#practice/' + collection + '/'
  if (location.hash.startsWith(prefix)) history.replaceState(null, '', prefix + current.id)
  let notation = current.chords.some((c) => !c[settings.notation]) ? 'roman' : settings.notation
  const last = results.at(-1)
  q = puzzle(
    current,
    mode,
    retry?.level ?? level(),
    notation,
    fresh,
    retry?.targets,
    last?.id === current.id ? last.targets : [],
    collection === 'riepel' ? riepel : [],
  )
  hinted = new Set()
  guessed = []
  finished = false
  $('feedback').hidden = true
  $('feedback').replaceChildren()
  $('answerBlock').hidden = false
  for (const name of ['function', 'figures']) {
    const unavailable = current.chords.some((c) => !c[name])
    $('notation').querySelector('[value="' + name + '"]').disabled = unavailable
    if (unavailable && notation === name) q.notation = notation = 'roman'
  }
  $('notation').value = notation
  $('notationText').textContent = t(labels[notation])
  $('notationLabel').hidden = mode === 'model'
  counters()
  const fullScore = current.texture === 'song' || (mode === 'model' && q.level > 1)
  setPlayer(current, fullScore ? 'score' : 'all')
  task()
  if (current.recording && ['recordings', 'romantic'].includes(collection)) listen(false)
}

function analysis(c, notation = q.notation) {
  return notation === 'figures' ? pitch(c.figures) : c[notation]
}
function symbol(c, notation = q.notation) {
  const value = analysis(c, notation)
  if (notation === 'function') return esc(value)
  if (notation === 'figures') {
    const [bass, figs] = value.split(' ')
    return (
      esc(bass) +
      '<span class="figure">' +
      figs
        .split('/')
        .map((n) => '<span>' + esc(n) + '</span>')
        .join('') +
      '</span>'
    )
  }
  return esc(value).replace(
    /(maj)?(\d)(?:\/(\d))?/,
    (_, major, top, bottom) =>
      (major || '') +
      '<span class="figure"><span>' +
      top +
      '</span>' +
      (bottom ? '<span>' + bottom + '</span>' : '') +
      '</span>',
  )
}
function puzzleCell(c, i) {
  const stage = guessed.length
  const target = q.targets.indexOf(i)
  const hidden = !finished && (mode === 'model' || target >= stage)
  const focus = mode === 'chord' && target === stage && !finished
  const status =
    target < 0
      ? ''
      : finished
        ? guessed[target] === c
          ? 'right'
          : 'wrong'
        : target < stage
          ? 'entered'
          : focus
            ? 'gap'
            : 'future'
  return { status, hidden, shown: status === 'entered' ? guessed[target] : c }
}
function sequence() {
  const { chords } = current
  const choir = !classroom && current.texture === 'satb'
  const { notation, names } = classroom
    ? classroomDisplay(initialURL.searchParams, current, settings)
    : { notation: q.notation, names: settings.names }
  if (!classroom) {
    const columns = chords.length <= 8 ? chords.length : Math.ceil(chords.length / 2)
    $('sequence').style.setProperty('--count', columns)
    $('sequence').className = [
      chords.length > 5 ? 'dense' : '',
      chords.length > 8 ? 'long' : '',
      choir ? 'chorale' : '',
    ].join(' ')
  }
  const modulates = chords.some((c) => c.key !== current.key)
  $('sequence').innerHTML = chords
    .map((c, i) => {
      const { status, hidden, shown } = classroom ? { shown: c } : puzzleCell(c, i)
      const primary = hidden ? (mode === 'model' ? icon('sound', 21) : '?') : symbol(shown, notation)
      const bassClue = hidden && mode === 'model' && q.level === 1
      const showName = !hidden && (names || finished)
      const desc =
        t('Play chord {n}', { n: i + 1 }) + (hidden ? '' : ', ' + pitch(shown.name) + ', ' + analysis(shown, notation))
      const attrs = classroom ? 'class="harmony"' : `class="cell ${status}" title="${esc(desc)}"`
      return `<button ${attrs} aria-label="${esc(desc)}" data-index="${i}">
      ${
        modulates && (!i || chords[i - 1].key !== c.key)
          ? '<span class="localKey">' + esc(keyName(c.key)) + '</span>'
          : ''
      }
      ${choir && !hidden && (!status || finished) ? staff(c) : ''}
      <span class="symbol">${primary}</span>${
        showName
          ? '<span class="name">' + esc(pitch(shown.name)) + '</span>'
          : bassClue
            ? '<span class="name">Bass ' + esc(pitch(c.bass)) + '</span>'
            : ''
      }
      ${status && finished ? icon(status === 'right' ? 'check' : 'close', 17) : ''}</button>`
    })
    .join('')
  for (const btn of $('sequence').children)
    btn.onclick = () => {
      closeVideo()
      audition(Number(btn.dataset.index))
    }
}
function task() {
  const model = mode === 'model'
  const multiple = q.targets.length > 1
  const stage = guessed.length
  const step = q.steps[stage]
  $('hint').hidden = $('skip').hidden = !step
  $('hint').disabled = hinted.has(stage)
  $('clue').hidden = !hinted.has(stage)
  if (hinted.has(stage)) renderClue()
  $('undo').hidden = !multiple
  $('undo').disabled = !stage
  $('question').textContent = model
    ? t('Which pattern do you hear?')
    : q.targets.length === current.chords.length
      ? t('Identify every chord')
      : multiple
        ? t('Find the missing chords')
        : t('Which chord is missing?')
  sequence()
  $('answers').className = model ? 'models' : ''
  if (!step) {
    $('instruction').textContent = t('Review your chords')
    $('answers').innerHTML = `<button id="checkAnswers" class="primary">${icon('check')} ${t('Check answers')}</button>`
    $('checkAnswers').onclick = () => grade(false)
    $('shortcuts').innerHTML = '<span><kbd>' + t('Enter') + '</kbd> ' + t('Check answers') + '</span>'
    return
  }
  $('instruction').textContent = model
    ? t('Choose a pattern')
    : multiple
      ? t('Choose chord {n} of {total}', { n: stage + 1, total: q.targets.length })
      : t('Choose a chord')
  if (!model && current.chords.some((c) => c.key !== current.key))
    $('instruction').textContent += ' · ' + keyName(step.expected.key)
  $('answers').innerHTML = step.answers
    .map(
      (c, i) => `<button class="answer" data-option="${i}"><kbd>${i + 1}</kbd>
    <span class="symbol">${model ? esc(patternName(c)) : symbol(c)}</span>
    ${!model && settings.names ? '<span class="name">' + esc(pitch(c.name)) + '</span>' : ''}</button>`,
    )
    .join('')
  for (const btn of $('answers').children) btn.onclick = () => answer(Number(btn.dataset.option))
  $('shortcuts').innerHTML =
    '<span><kbd>' +
    t('Space') +
    '</kbd> ' +
    t('Play / pause') +
    '</span><span><kbd>1</kbd>–<kbd>4</kbd> ' +
    t('Answer') +
    '</span><span><kbd>H</kbd> ' +
    t('Hint') +
    '</span>'
  if (multiple) $('shortcuts').innerHTML += '<span><kbd>⌫</kbd> ' + t('Undo') + '</span>'
}
function showHint() {
  if (finished || !q.steps[guessed.length] || hinted.has(guessed.length)) return
  hinted.add(guessed.length)
  $('hint').disabled = true
  renderClue()
}
function renderClue() {
  const c = q.steps[guessed.length].expected
  const clue =
    mode === 'model'
      ? t(models[current.model])
      : t('Chord {n} has {bass} in the bass and {count} distinct notes.', {
          n: q.targets[guessed.length] + 1,
          bass: pitch(c.bass),
          count: c.names.length + Number(!!c.pedal && !c.names.includes(c.bass)),
        })
  $('clue').textContent = clue + '  ·  ' + t('Half XP')
  $('clue').hidden = false
}
function answer(index) {
  const option = q.steps[guessed.length]?.answers[index]
  if (finished || !option) return
  guessed.push(option)
  if (q.steps.length === 1) grade(false)
  else {
    task()
    $('checkAnswers')?.focus({ preventScroll: true })
  }
}
function undo() {
  if (finished || !guessed.length) return
  guessed.pop()
  task()
}
function grade(skip) {
  if (finished || (!skip && guessed.length !== q.steps.length)) return
  finished = true
  const correct = !skip && q.steps.every((step, i) => step.expected === guessed[i])
  const result = {
    mode,
    id: current.id,
    collection,
    title: current.title,
    model: current.model,
    targets: q.targets,
    correct,
    hint: hinted.size > 0,
    skip,
    level: q.level,
  }
  result.points = record(stats, result, settings.difficulty === '0')
  results.push(result)
  save('stats', stats)
  counters()
  sequence()
  $('hint').hidden = $('skip').hidden = $('answerBlock').hidden = $('clue').hidden = true
  renderFeedback(result)
  $('feedback').scrollIntoView({ block: 'nearest' })
  $('next').focus({ preventScroll: true })
}
function renderFeedback(result) {
  const { correct, skip } = result
  let summary
  const corrections = []
  if (q.steps.length > 1 && !skip) {
    q.steps.forEach(({ expected }, j) => {
      if (guessed[j] !== expected)
        corrections.push(`#${q.targets[j] + 1}  ${analysis(guessed[j])} → ${analysis(expected)}`)
    })
    const total = q.steps.length
    summary = t('{n} of {total} correct', { n: total - corrections.length, total })
    if (correct) summary += ' · +' + result.points + ' XP'
  } else {
    const label = mode === 'model' ? patternName : analysis
    const lead = correct
      ? t('Correct!') + '  +' + result.points + ' XP'
      : skip
        ? t('Skipped · Solution')
        : t('You chose {answer} · Solution', { answer: label(guessed[0]) })
    summary = lead + ' · ' + q.steps.map((step) => label(step.expected)).join(' → ')
  }
  $('feedback').className = correct ? 'success' : 'review'
  $('feedback').innerHTML = `<div><strong>${icon(correct ? 'check' : 'music')} ${esc(summary)}</strong>
    ${corrections.length ? '<p class="corrections">' + corrections.map((s) => '<span>' + esc(s) + '</span>').join('') + '</p>' : ''}
    <p>${esc(explanation(current))}</p></div>
    <button class="primary" id="next">${
      singleDoor ? t('Back to calendar') : results.length >= sessionSize ? t('See results') : t('Next puzzle')
    } ${icon('arrow')}</button>`
  $('feedback').hidden = false
  $('next').onclick = next
  $('shortcuts').innerHTML =
    '<span><kbd>' +
    t('Space') +
    '</kbd> ' +
    t('Play / pause') +
    '</span><span><kbd>' +
    t('Enter') +
    '</kbd> ' +
    t('Continue') +
    '</span>'
}
function next() {
  if (!finished) return
  if (singleDoor) {
    location.hash = 'carols'
    return
  }
  if (results.length < sessionSize) {
    begin()
    $('practice').scrollIntoView({ block: 'start' })
  } else {
    pause(true)
    closeVideo()
    $('game').hidden = true
    $('summary').hidden = false
    renderSummary()
  }
}
function renderSummary() {
  const missed = results.filter((r) => !r.correct)
  $('summary').innerHTML = `<div class="eyebrow">${t('Session complete')}</div><h1>${t(
    '{n} of {total} correct',
    { n: sessionSize - missed.length, total: sessionSize },
  )}</h1>
      <h3>+${results.reduce((a, r) => a + r.points, 0)} ${t('XP earned')}</h3>${historyList(results)}
      <div class="actions">${
        missed.length ? '<button id="review">' + t('Review missed puzzles') + '</button>' : ''
      }<button class="primary" id="again">${t('Play again')} ${icon('arrow')}</button></div>`
  $('again').onclick = () => reset()
  if ($('review'))
    $('review').onclick = () => {
      review = missed
      sessionSize = missed.length
      results = []
      begin()
    }
}
function reset(piece) {
  singleDoor = collection === 'carols' && !!piece
  sessionSize = singleDoor ? 1 : roundSize
  review = []
  results = []
  begin(piece)
}

$('hint').onclick = showHint
$('skip').onclick = () => grade(true)
$('undo').onclick = undo
$('notation').onchange = () => {
  settings.notation = $('notation').value
  save('settings', settings)
  q.notation = settings.notation
  $('notationText').textContent = t(labels[q.notation])
  task()
}
for (const button of document.querySelectorAll('[data-mode]'))
  button.onclick = () => {
    const requested = button.dataset.mode
    if (mode === requested) return
    if (practiceMode(requested, pieces) !== requested) {
      history.replaceState(null, '', '#practice')
      practiceGroup('classical', undefined, requested)
    } else {
      practiceGroup(collection, undefined, requested)
    }
  }

function dialog(title, content) {
  closeVideo()
  pause()
  modal.innerHTML = `<div class="dialogHead"><h2 id="modalTitle">${esc(
    title,
  )}</h2><button class="icon" aria-label="${t('Close')}">${icon('close')}</button></div>${content}`
  modal.querySelector('button').onclick = () => modal.close()
  if (!modal.open) modal.showModal()
}
modal.onclose = () => modal.replaceChildren()
modal.onclick = (e) => {
  if (e.target === modal) {
    const b = modal.getBoundingClientRect()
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) modal.close()
  }
}
function difficultyOptions() {
  const length = view === 'practice' && current ? current.chords.length : 0
  const amounts = ['', 'One missing chord', 'About a third hidden', 'About two thirds hidden', 'All chords hidden']
  return levels.slice(0, maxLevel[mode] + 1).map((label, i) => {
    const active = setting() === i
    const button = `<button data-level="${i}" aria-pressed="${active}">${t(label)}`
    if (mode === 'model') return button + '</button>'
    const count = i && gapCount(length || 8, i)
    const detail = !i
      ? t('Follows your progress')
      : length
        ? t('{n} of {total} hidden', { n: count, total: length })
        : t(amounts[i])
    const preview = i
      ? Array.from({ length: length || 8 }, (_, j) => `<i class="${j < count ? 'missing' : ''}"></i>`).join('')
      : icon('adaptive', 17)
    return button + `<span aria-hidden="true">${preview}</span><small>${detail}</small></button>`
  }).join('')
}
function preferences() {
  dialog(
    t('Practice settings'),
    `<h3>${t('Difficulty')}</h3>
    <div class="options ${mode === 'chord' ? 'gapLevels' : ''}">${difficultyOptions()}</div>
    <p>${t('Adaptive raises the level after three unassisted wins. Mistakes bring easier puzzles back.')}
    ${mode === 'model' ? t('Only Foundation shows the bass clues.') : t('Full analysis starts with every chord blank.')}</p>
    <label class="check"><input type="checkbox" id="showNames" ${settings.names ? 'checked' : ''}> ${t(
      'Show chord names under the analysis',
    )}</label>
    <hr><h3>${t('How to play')}</h3><p>${t(
      mode === 'model'
        ? 'Play the excerpt and choose the pattern you hear. Tap a chord to hear it alone.'
        : 'Tap any chord to hear it. Fill the highlighted gap. For several gaps, use Undo to revise your choices before checking them.',
    )}</p>
    <p>${t(
      'Solve a puzzle for {min}–{max} XP. Hints halve the reward. A miss or skip breaks your streak. Progress is saved in this browser.',
      { min: 20, max: (maxLevel[mode] + 1) * 10 },
    )}</p>
    <p class="small">${t(
      'Salamander Grand Piano by',
    )} <a href="https://github.com/Tonejs/audio/tree/master/salamander" target="_blank" rel="noopener">Alexander Holm</a> · <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a>. ${t(
      'Samples are repitched and mixed during playback.',
    )}</p>`,
  )
  for (const btn of modal.querySelectorAll('[data-level]'))
    btn.onclick = () => {
      settings.difficulty = btn.dataset.level
      save('settings', settings)
      modal.close()
      if (!current || finished) counters()
      else {
        review = []
        sessionSize = singleDoor ? 1 : roundSize
        begin(current)
      }
    }
  $('showNames').onchange = (e) => {
    settings.names = e.target.checked
    save('settings', settings)
    if (current && !finished) task()
  }
}
$('settings').onclick = $('difficulty').onclick = preferences
function download(list, name) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(pack(list), null, 2)], { type: 'application/json' }),
  )
  const a = document.createElement('a')
  a.href = url
  a.download = name + '.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
function details(p) {
  const { source: s, recording: r } = p
  const yt = r ? 'https://www.youtube.com/watch?v=' + r.youtube + '&t=' + r.start + 's' : ''
  const slide = classroomURL(location.href, p, groups, language, settings)
  const reveal = slide && new URL(slide)
  reveal?.searchParams.set('reveal', '1')
  dialog(
    pieceTitle(p),
    `<h3>${esc(composerName(p))}</h3><p>${esc(workName(p))} · ${esc(keyName(p.key))} · ${p.bpm} BPM</p>
    ${slide ? `<p><a href="${esc(slide.href)}" target="_blank" rel="noopener">${t('Classroom view')} ${icon('external', 15)}</a>
      · <a href="${esc(reveal.href)}" target="_blank" rel="noopener">${t('Reveal one chord at a time')} ${icon('external', 15)}</a></p>` : ''}
    <p>${
      p.scoreNotes
        ? p.texture === 'song'
          ? t('Listen to the tune with a Gradus harmonization, then isolate the chords or the bass.')
          : t('Compare the score on piano with the harmonic reduction or its bass line. The key shown is local.')
        : p.texture === 'satb'
          ? t('The staves show the four pitches at each chord onset. Select a voice to hear its line.') +
            ' ' +
            (p.parts
              ? t('The piano also plays the moving notes between these attacks.')
              : t('This is a four-part harmonic reduction.'))
          : p.texture === 'prelude'
            ? t('The piano plays the arpeggios of the opening four bars.')
            : t('The piano plays a harmonic reduction. The original rhythm and texture may differ.')
    }</p>
    ${
      r
        ? `<div id="recording"><button id="listen" class="primary">${icon('play', 15)} ${t(
            'Hear recording',
          )} · ${r.end - r.start}s</button></div>
      <p class="small"><a href="${yt}" target="_blank" rel="noopener">${esc(r.by)} ${t('on YouTube')} ${icon(
        'external',
        14,
      )}</a> · ${r.start}–${r.end} s</p>`
        : ''
    }
    ${
      s
        ? `<p>${t(p.texture === 'song' ? 'Melody' : 'Analysis')} ·
          <a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)} ${icon('external', 14)}</a></p>`
        : ''
    }
    ${
      s?.license === 'https://creativecommons.org/licenses/by-nc-sa/3.0/' && Array.isArray(s.annotators)
        ? '<p class="small">' +
          t('Adapted from annotations by') +
          ' ' +
          esc(s.annotators.join(', ')) +
          '. <a href="https://creativecommons.org/licenses/by-nc-sa/3.0/" target="_blank" rel="noopener">CC BY-NC-SA 3.0</a></p>'
        : ''
    }
    ${
      s?.urls?.song && /^https:\/\/www\.hooktheory\.com\//.test(s.urls.song)
        ? '<p><a href="' +
          esc(s.urls.song) +
          '" target="_blank" rel="noopener">' +
          t('Original TheoryTab') +
          ' ' +
          icon('external', 14) +
          '</a></p>'
        : ''
    }
    ${
      s?.license === 'https://creativecommons.org/licenses/by/4.0/'
        ? '<p class="small">' +
          t('Adapted four-part reduction') +
          ' · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a></p>'
        : ''
    }
    ${s?.encoding ? '<p class="small">' + t('Score') + ' · ' + esc(s.encoding) + '</p>' : ''}
    ${
      s?.license === 'https://creativecommons.org/licenses/by-nc-sa/4.0/' && Array.isArray(s.annotators)
        ? '<p class="small">' + t('Adapted from annotations by') + ' ' + esc(s.annotators.join(', ')) +
          '. ' + t('Piano reduction and pattern analysis by Gradus.') +
          ' <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noopener">CC BY-NC-SA 4.0</a></p>'
        : ''
    }
    ${
      p.texture === 'satb'
        ? '<p class="small"><a href="https://themusicarcade.com/chorale-ears.html" target="_blank" rel="noopener">' +
          t('Explore The Music Arcade’s Chorale Ear Trainer') +
          ' ' +
          icon('external', 13) +
          '</a></p>'
        : ''
    }
    <hr><button class="plain" id="export">${icon('download')} ${t('Export excerpt as JSON')}</button>`,
  )
  if (r)
    $('listen').onclick = () => {
      $('recording').innerHTML = performancePlayer(r)
    }
  $('export').onclick = () => download([p], p.id)
}
$('detailsButton').onclick = () => details(current)
$('performance').onclick = () => listen()

function classroomSelection(matches) {
  const choices = matches.filter((p) => !imported.includes(p))
  const selected = new Set(choices)
  const imports = choices.length < matches.length
    ? `<p class="small">${t('Imported excerpts are only available in this tab and cannot be linked.')}</p>`
    : ''
  if (!choices.length) return dialog(t('Classroom set'), imports)
  dialog(
    t('Classroom set'),
    `<p class="small">${t('Use the filtered list or clear it and select excerpts in the order you want. Press Enter for the next excerpt and Shift+Enter to go back.')}</p>
    ${imports}
    <div class="setHeading">
      <label class="check"><input id="selectAll" type="checkbox">${t('Select all')}</label>
      <span id="setCount" aria-live="polite"></span>
    </div>
    <div class="setChoices">${choices.map((p) => `<label class="row">
      <input type="checkbox" checked>
      <span><b>${esc(pieceTitle(p))}</b><small>${esc(composerName(p))} · ${esc(workName(p))}</small></span>
      <span class="setOrder" aria-hidden="true"></span>
    </label>`).join('')}</div>
    <label class="check"><input type="checkbox" id="revealSet" checked>${t('Reveal one chord at a time')}</label>
    <div class="actions setActions">
      <button id="copySet" aria-live="polite"></button>
      <a class="primary" id="openSet" target="_blank" rel="noopener">${t('Open set')} ${icon('external', 15)}</a>
    </div>
    <input id="setAddress" readonly hidden aria-label="${t('Classroom link')}">`,
  )
  const all = $('selectAll')
  const boxes = modal.querySelectorAll('.setChoices input')
  const reveal = $('revealSet')
  const link = $('openSet')
  const copy = $('copySet')
  const address = $('setAddress')
  function update() {
    const list = [...selected]
    const order = new Map(list.map((p, i) => [p, i + 1]))
    boxes.forEach((box, i) => {
      box.checked = selected.has(choices[i])
      box.parentElement.querySelector('.setOrder').textContent = order.get(choices[i]) || ''
    })
    all.checked = selected.size === choices.length
    all.indeterminate = selected.size > 0 && !all.checked
    $('setCount').textContent = t('{n} selected', { n: selected.size })
    const url = classroomSetURL(location.href, list, groups, language, settings, reveal.checked)
    if (url) link.href = url.href
    else link.removeAttribute('href')
    copy.disabled = !url
    copy.textContent = t('Copy link')
    address.hidden = true
  }
  all.onchange = () => {
    selected.clear()
    if (all.checked) choices.forEach((p) => selected.add(p))
    update()
  }
  boxes.forEach((box, i) => {
    box.onchange = () => {
      if (box.checked) selected.add(choices[i])
      else selected.delete(choices[i])
      update()
    }
  })
  reveal.onchange = update
  copy.onclick = async () => {
    const url = link.href
    try {
      await navigator.clipboard.writeText(url)
      if (url === link.href) copy.textContent = t('Link copied')
    } catch {
      address.value = link.href
      address.hidden = false
      address.select()
    }
  }
  update()
}

function repertoire(filters = {}) {
  const repertoirePieces = [...imported, ...library]
  $('repertoire').innerHTML = `<div class="pageHead"><h1>${t('Repertoire')}</h1><div class="actions">
    <button id="import">${icon('upload', 17)} Import</button>
    <button id="download">${icon('download', 17)} Export</button></div></div>
    <div class="filters">
    <select id="subset" aria-label="${t('Collection')}"><option value="">${t('All collections')}</option>
    ${[...repertoireGroups, 'imported']
      .filter((g) => groups[g]?.length)
      .map((g) => '<option value="' + g + '">' + t(groupNames[g]) + '</option>')
      .join('')}</select>
    <input type="search" id="search" placeholder="${t(
      'Search works, composers, or patterns',
    )}" aria-label="${t('Search repertoire')}">
    <select id="period" aria-label="${t('Period')}"><option value="">${t('All periods')}</option>${[
      ...new Set(repertoirePieces.map((p) => p.period)),
    ]
      .map((p) => '<option value="' + esc(p) + '">' + esc(t(p)) + '</option>')
      .join('')}</select>
    <select id="type" aria-label="${t('Exercise type')}"><option value="chord">${t(
      'Missing chords',
    )}</option><option value="model">${t('Patterns')}</option>
    <optgroup label="${t('Patterns')}">${Object.keys(models)
      .map((name) => `<option value="${name}">${patternName(name)}</option>`)
      .join('')}</optgroup></select></div>
    <div class="repertoireLinks"><a href="#songs">${icon('search', 16)} ${t(
      'Search HookTheory',
    )}</a><button class="plain" id="classroomFiltered">${icon('layers', 16)} ${t('Classroom set')}</button>
    <button class="plain" id="practiceFiltered">${t('Practice selection')} ${icon(
      'play',
      14,
    )}</button></div>
    <div id="rows"></div>
    <p class="small learning">${t(
      'Further listening',
    )} · <a href="https://www.gmajormusictheory.org/Listening/progressions/Progressions.html" target="_blank" rel="noopener">G Major Music Theory</a> · <a href="https://openmusic.academy/docs/knLez34g2TU49obiYFoJpD" target="_blank" rel="noopener">${t(
      'Bruckner at Open Music Academy',
    )}</a> · <a href="https://themusicarcade.com/chorale-ears.html" target="_blank" rel="noopener">The Music Arcade</a></p>`
  $('type').value = modeFromURL(new URL(location.href))
  for (const [id, value] of Object.entries(filters)) $(id).value = value
  function list() {
    const search = $('search').value.toLowerCase().trim()
    const period = $('period').value
    const filter = $('type').value
    const type = filter === 'chord' ? 'chord' : 'model'
    const subset = $('subset').value
    const matches = (subset ? groups[subset] : repertoirePieces).filter(
      (p) =>
        (!period || p.period === period) &&
        (type === 'chord' || (p.model && (filter === 'model' || p.model === filter))) &&
        [
          p.title,
          p.composer,
          p.work,
          p.model,
          patternName(p.model, 'en'),
          p.key,
          pieceTitle(p, 'de'),
          workName(p, 'de'),
          keyName(p.key, 'de'),
          composerName(p),
        ]
          .join(' ')
          .toLowerCase()
          .includes(search),
    )
    $('rows').innerHTML =
      '<p class="eyebrow">' +
      matches.length +
      ' ' +
      t(matches.length === 1 ? 'excerpt' : 'excerpts') +
      '</p>' +
      matches
        .map(
          (p, i) =>
            `<div class="row"><button class="entry" data-start="${i}"><span class="circle">${icon(
              'play',
              16,
            )}</span>
      <span><b>${esc(pieceTitle(p))}</b><small>${esc(composerName(p))} · ${esc(
        workName(p),
      )}</small></span></button>
      <span class="tag">${esc(keyName(p.key))}</span><span class="tag">${
        type === 'model' ? esc(patternName(p.model)) : t(levels[p.level])
      }</span>
      <button class="icon" aria-label="${t('Details for')} ${esc(pieceTitle(p))}" data-detail="${i}">${icon(
        'info',
      )}</button></div>`,
        )
        .join('')
    for (const btn of document.querySelectorAll('[data-start]'))
      btn.onclick = () => {
        const item = matches[btn.dataset.start]
        const group =
          subset || (imported.includes(item) ? 'imported' : item.texture === 'satb' ? 'bach' : 'classical')
        if (groups.patterns.includes(item)) {
          history.replaceState(null, '', modeURL(location.href, type))
          location.hash = 'practice/' + group + '/' + item.id
        } else {
          practiceGroup(group, item, type)
          location.hash = 'practice'
        }
      }
    for (const btn of document.querySelectorAll('[data-detail]'))
      btn.onclick = () => details(matches[btn.dataset.detail])
    $('classroomFiltered').disabled = !matches.length
    $('classroomFiltered').onclick = () => classroomSelection(matches)
    $('practiceFiltered').disabled = !matches.length
    $('practiceFiltered').onclick = () => {
      groups.selection = matches
      groupNames.selection = 'Selection'
      practiceGroup('selection', undefined, type)
      location.hash = 'practice'
    }
    $('download').disabled = !matches.length
    $('download').onclick = () => download(matches, 'gradus')
  }
  $('subset').onchange = $('period').onchange = $('type').onchange = $('search').oninput = list
  list()
  $('import').onclick = () => {
    dialog(
      t('Import excerpts'),
      `<p>${t(
        'Open a Gradus JSON pack for this tab. The file stays on this device. Export an excerpt to see the format.',
      )}</p>
      <p>${t(
        'For Sheet Sage HookTheory files, first use the',
      )} <a target="_blank" rel="noopener" href="https://github.com/MUK-Labs/Gradus#hooktheory">${t(
        'local converter',
      )}</a>.</p>
      <input id="file" type="file" accept=".json,application/json"><p id="fileStatus" role="status"></p>`,
    )
    $('file').onchange = async (e) => {
      const file = e.target.files[0]
      if (!file) return
      try {
        if (file.size > 4000000) throw Error('Choose a pack smaller than 4 MB.')
        const pack = readPack(JSON.parse(await file.text()), library.length + 500)
        const fresh = pack.filter((p) => !repertoirePieces.some((other) => other.id === p.id))
        if (!fresh.length) throw Error('All excerpt IDs are already in your repertoire.')
        if (imported.length + fresh.length > 500) throw Error('Limit this tab to 500 imported excerpts.')
        imported = [...imported, ...fresh]
        groups.imported = imported
        modal.close()
        repertoire()
        $('type').value = 'chord'
        $('type').onchange()
        $('rows').insertAdjacentHTML(
          'afterbegin',
          '<p role="status">' +
            (fresh.length === 1
              ? t('Added one excerpt. Existing IDs were kept.')
              : t('Added {n} excerpts. Existing IDs were kept.', { n: fresh.length })) +
            '</p>',
        )
      } catch (error) {
        if ($('fileStatus')) $('fileStatus').textContent = errorText(error)
      }
    }
  }
}

function historyList(list) {
  return list
    .map((r) => {
      const p = (groups[r.collection] || pieces).find((p) => p.id === r.id)
      return `<div class="row"><span class="circle ${r.correct ? 'won' : 'missed'}">${icon(
        r.correct ? 'check' : r.skip ? 'skip' : 'close',
      )}</span>
      <span><b>${esc(pieceTitle(p || { title: r.title || r.id }))}</b><small>${t(
        modeLabel[r.mode],
      )} · ${t(levels[r.level])}</small></span>
      <span class="score">+${r.points} XP</span></div>`
    })
    .join('')
}
function progress() {
  $('progress').innerHTML = `<h1>${t('Progress')}</h1><div class="stats">
    ${[
      ['Total XP', stats.xp],
      ['Puzzles played', stats.total],
      ['Accuracy', stats.total ? Math.round((100 * stats.correct) / stats.total) + '%' : '—'],
      ['Best streak', stats.best],
    ]
      .map(([l, v]) => '<div><b>' + v + '</b>' + t(l) + '</div>')
      .join('')}
    </div><h2>${t('Adaptive levels')}</h2>${Object.keys(modeLabel)
      .map(
        (m) => `<p class="row"><b>${t(modeLabel[m])}</b>
      <span class="score">${t(levels[levelFor(stats, m, 0)])}</span><progress max="${skillLimit(m) + 1}" value="${
        1 + stats.skill[m]
      }" aria-label="${t(modeLabel[m])}"></progress></p>`,
      )
      .join('')}
    <h2>${t('Recent puzzles')}</h2>${
      historyList(stats.history.filter((r) => calendar || r.collection !== 'carols').slice(0, 10)) ||
      '<p>' + t('Complete a puzzle to see your results here.') + '</p>'
    }
    <p class="small">${t('Progress is stored in this browser.')}</p>`
}
// Repaint the current state without picking, grading or replaying a puzzle.
function switchLanguage(next) {
  if (next === language) return
  setLanguage(next)
  save('language', language)
  const url = new URL(location.href)
  url.searchParams.set('lang', language)
  history.replaceState(null, '', url)
  pageLabels()
  counters()
  if (current) translatePractice()
  calendar?.render(view)
  if (view === 'progress') progress()
  if (view === 'repertoire') {
    const filters = Object.fromEntries(['type', 'subset', 'period', 'search'].map((id) => [id, $(id).value]))
    repertoire(filters)
  }
  if (view === 'songs' && $('songQuery')) showSongs($('songQuery').value, true)
}
function translatePractice() {
  recordingLabel()
  if (!$('video').hidden) videoActions()
  $('notationText').textContent = t(labels[q.notation])
  if (!$('summary').hidden) renderSummary()
  else if (finished) {
    sequence()
    renderFeedback(results.at(-1))
  } else task()
  refreshPlayer()
}
for (const button of document.querySelectorAll('[data-lang]'))
  button.onclick = () => switchLanguage(button.dataset.lang)

function showSongs(initial, restore = false) {
  songView(
    catalogue,
    (passages, index) => {
      location.hash = 'song/' + passages[index].id
    },
    initial,
    restore,
  )
}
function showSlide(index) {
  slideIndex = index
  current = materialize(slides[index])
  document.title = pieceTitle(current) + ' · ' + composerName(current)
  setPlayer(current, current.texture === 'song' ? 'score' : 'all', { preload: false })
  if (slides.length > 1) $('details').append(' · ' + (index + 1) + ' / ' + slides.length)
  sequence()
  stepReveal = prepareReveal(initialURL, $('sequence').children)
  $('classroom').hidden = false
  layoutSlide()
}
async function route() {
  const token = ++generation
  pause()
  if (view === 'practice' && location.hash !== '#practice') closeVideo()
  const pages = ['practice', 'repertoire', 'songs', 'progress']
  if (calendar) pages.push('carols')
  const [path, params] = location.hash.slice(1).split('?')
  const [page, set, id] = path.split('/')
  view = classroom ? 'classroom' : calendar && !page ? 'carols' : pages.includes(page) ? page : 'practice'
  for (const name of pages) $(name).hidden = name !== view
  for (const link of document.querySelectorAll('nav a')) {
    if (link.hash === '#' + view) link.setAttribute('aria-current', 'page')
    else link.removeAttribute('aria-current')
  }
  window.scrollTo(0, 0)
  $('error').hidden = true
  $('pending').hidden = true
  try {
    if (view === 'songs' || set === 'hooktheory' || page === 'song') {
      if (!catalogue) {
        $(view).hidden = true
        $('pending').hidden = classroom
      }
      await songsReady()
      if (token !== generation) return
      $('pending').hidden = true
      $(view).hidden = false
    }
    if (classroom) {
      slides = classroomSet(path, groups)
      if (!slides.length) throw Error(t('This excerpt is unavailable'))
      showSlide(0)
      return
    }
    calendar?.render(view, singleDoor ? current?.id : null)
    if (view === 'songs') showSongs(new URLSearchParams(params).get('q') || '')
    const requested = modeFromURL(new URL(location.href))
    if (page === 'song') {
      const hit = catalogue.entries.find((e) => e.passages.some((p) => p.id === set))
      if (!hit) throw Error(t('This song passage is unavailable'))
      groups.song = hit.passages
      practiceGroup(
        'song',
        hit.passages.find((p) => p.id === set),
        requested,
      )
    } else if (view === 'practice' && set && Object.hasOwn(groups, set) && groups[set]?.length) {
      const first = id && groups[set].find((piece) => piece.id === id)
      practiceGroup(set, first, requested)
    } else if (view === 'practice' && (!current || mode !== requested)) {
      practiceGroup('classical', undefined, requested)
    }
    if (view === 'repertoire') {
      const pattern = new URLSearchParams(params).get('pattern')
      repertoire(Object.hasOwn(models, pattern) ? { type: pattern } : {})
    }
    if (view === 'progress') progress()
  } catch (e) {
    if (token !== generation) return
    $('pending').hidden = true
    if (classroom) $('classroom').hidden = true
    if (!current) $('practice').hidden = true
    if (view === 'songs') $('songs').textContent = ''
    $('error').textContent = errorText(e) + '. ' + t('Reload to try again.')
    $('error').hidden = false
  }
}
document.addEventListener('keydown', (e) => {
  if (
    !['practice', 'classroom'].includes(view) ||
    !current ||
    $(view).hidden ||
    e.metaKey ||
    e.ctrlKey ||
    e.altKey ||
    e.repeat ||
    modal.open ||
    ['INPUT', 'SELECT'].includes(e.target.tagName) ||
    $('game').hidden
  )
    return
  if (e.code === 'Space') {
    e.preventDefault()
    $('play').click()
  } else if (classroom) {
    const destination = slideDestination(e.key, e.shiftKey, slideIndex, slides.length)
    if (destination !== undefined) {
      e.preventDefault()
      if (destination !== slideIndex) showSlide(destination)
    } else if (stepReveal?.(e.key)) {
      e.preventDefault()
      layoutSlide()
    } else if (e.key.toLowerCase() === 'f' && document.fullscreenEnabled) {
      const toggle = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
      toggle.catch(() => {}) // A slide host can deny fullscreen. Keep the viewport layout.
    }
  } else if (e.key === 'Backspace' && !finished && guessed.length) {
    e.preventDefault()
    undo()
  } else if (e.key === 'Enter' && !e.target.closest('button,a')) {
    if (finished) next()
    else if (guessed.length === q.steps.length) grade(false)
  } else if (e.key.toLowerCase() === 'h') showHint()
  else if (/^[1-4]$/.test(e.key)) answer(Number(e.key) - 1)
})
try {
  const [core, expansion, romantic, bc, satb, patterns] = await Promise.all(
    ['repertoire', 'expansion', 'romantic', 'bach', 'chorales', 'patterns'].map(async (name) =>
      readPack(await fetchData(name)),
    ),
  )
  const bach = [...satb, ...bc]
  const recordings = [...core.filter((p) => p.recording), ...romantic]
  pieces = [...core, ...expansion, ...romantic, ...satb, ...patterns]
  library = [...pieces, ...bc]
  groups = {
    all: library,
    classical: pieces,
    riepel: patterns.filter((p) => riepel.includes(p.model)),
    patterns, expansion, romantic, recordings, bach, satb, imported,
  }
  // Keep the bonus collection out of the main library, search index and bulk export.
  if (carolsEnabled(initialURL)) {
    groups.carols = readPack(await fetchData('carols'))
    if (!classroom) {
      const { createCalendar } = await import('./advent.mjs')
      calendar = createCalendar({ songs: groups.carols, stats, levels, roundSize, read, save, esc })
    }
  }
  // A direct link only needs the selected passage. Avoid rendering audio for a hidden puzzle.
  if (!classroom) counters()
  window.addEventListener('hashchange', route)
  route()
} catch (error) {
  $('practice').hidden = true
  $('error').hidden = false
  $('error').textContent = t('Could not load the repertoire. Refresh to try again.') + ' ' + errorText(error)
  console.error(error)
}
