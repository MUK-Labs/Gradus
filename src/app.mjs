import { staff } from './staff.mjs'
import { indexSongs, materialize, songView } from './songs.mjs'
import { models, readPack, pack } from './music.mjs'
import { newStats, levelFor, record, pick, puzzle } from './game.mjs'
import { pause, audition, setPlayer } from './player.mjs'
import { icon } from './icons.mjs'

const $ = (id) => document.getElementById(id)
const esc = (text) =>
  String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const keyName = (key) => key.replace('b', '♭').replace('#', '♯')
const read = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem('stufen1.' + key)) ?? fallback
  } catch {
    return fallback
  }
}
function save(key, value) {
  try {
    localStorage.setItem('stufen1.' + key, JSON.stringify(value))
  } catch {
    $('error').hidden = false
    $('error').textContent = 'Local storage is unavailable. Progress will last until you close this tab.'
  }
}
const settings = read('settings', { notation: 'roman', difficulty: '0', names: true })
const stats = read('stats', newStats())
const roundSize = 5
let sessionSize = roundSize
const levels = ['Adaptive', 'Foundation', 'Intermediate', 'Advanced']
const modeLabel = { chord: 'Missing chords', model: 'Satzmodelle' }
const labels = { roman: 'Stufen', function: 'Functions', figures: 'Figured bass' }
const modal = $('modal')
let library,
  pieces,
  current,
  q,
  mode = 'chord',
  results = [],
  stage,
  hint,
  guessed,
  view,
  review = [],
  imported = []
let finished = false
const level = () => levelFor(stats, mode, settings.difficulty)

let collection = 'classical',
  catalogue,
  loadingSongs,
  generation = 0
let groups = {}
const groupNames = {
  classical: 'Classical mix',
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
  if (!response.ok) throw Error('Could not load ' + name)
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
function practiceGroup(group, first) {
  collection = group
  pieces = groups[group]
  if (mode === 'model' && !pieces.some((p) => p.model)) mode = 'chord'
  reset(first)
}
function chooseCollection() {
  const sets = ['classical', 'expansion', 'bach', 'satb', 'recordings', 'romantic', 'hooktheory', 'imported']
  const descriptions = [
    'Classical repertoire and studies',
    '20 selected Sheet Sage passages',
    '100 BCMH reductions and 12 complete voice excerpts',
    'All four voices with passing notes',
    'Classical and Romantic performances',
    'Mixture, altered chords and modulations',
    'The searchable Sheet Sage collection',
    'Packs opened in this tab',
  ]
  dialog(
    'Practice collection',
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
                groupNames[key] +
                '</b><small>' +
                descriptions[i] +
                '</small></span><span>' +
                count.toLocaleString('en-US') +
                '</span></button>'
        })
        .join('') +
      '</div><a id="openSearch" href="#songs">' +
      icon('search') +
      ' Search by title or artist</a>',
  )
  $('openSearch').onclick = () => modal.close()
  for (const b of modal.querySelectorAll('[data-set]'))
    b.onclick = () => {
      modal.close()
      const hash = '#practice/' + b.dataset.set
      if (location.hash === hash) route()
      else location.hash = hash
    }
}
$('collection').onclick = chooseCollection
function closeVideo() {
  $('video').hidden = true
  $('video').replaceChildren()
  $('performance').innerHTML = icon('play', 11) + ' Recording'
}
function performancePlayer(r, autoplay = true) {
  return `<iframe title="Performance on YouTube" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; fullscreen" src="https://www.youtube-nocookie.com/embed/${
    r.youtube
  }?autoplay=${Number(autoplay)}&amp;start=${r.start}&amp;end=${r.end}&amp;playsinline=1&amp;rel=0"></iframe>`
}
function listen(autoplay = true) {
  if (!$('video').hidden) {
    closeVideo()
    return
  }
  pause(true)
  const r = current.recording
  $('video').hidden = false
  $('video').innerHTML =
    performancePlayer(r, autoplay) +
    `<div><div class="eyebrow">Original recording</div><h3>${esc(r.by)}</h3>
    <p>${r.start}–${r.end} seconds · ${r.end - r.start}s excerpt</p>
    <button class="plain" id="replayVideo">${icon('repeat', 16)} Replay excerpt</button>
    <button class="plain" id="usePiano">${icon('music', 16)} Play piano version</button>
    <button class="plain" id="closeVideo">${icon('close', 16)} Close</button>
    <p><a target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=${r.youtube}&amp;t=${
      r.start
    }s">Open on YouTube ${icon('external', 14)}</a></p></div>`
  $('performance').textContent = 'Close recording'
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
  $('collection').innerHTML = icon('books', 17) + groupNames[collection] + icon('down', 15)
  $('collection').title = 'Choose practice collection · ' + groupNames[collection]
  $('xp').innerHTML = icon('star', 21) + stats.xp + ' XP'
  $('streak').innerHTML = icon('flame', 21) + stats.streak
  $('streak').setAttribute('aria-label', stats.streak + ' correct in a row')
  $('step').innerHTML =
    '<span>Puzzle <b>' +
    Math.min(sessionSize, results.length + (finished ? 0 : 1)) +
    '</b> of ' +
    sessionSize +
    '</span><div class="meter">' +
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
  $('difficulty').innerHTML = icon('adaptive', 16) + levels[settings.difficulty] + icon('down', 15)
  $('difficulty').title = 'Difficulty · ' + levels[level()]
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
  if (collection === 'song' && location.hash.startsWith('#song/'))
    history.replaceState(null, '', '#song/' + current.id)
  let notation = current.chords.some((c) => !c[settings.notation]) ? 'roman' : settings.notation
  const last = results.at(-1)
  q = puzzle(
    current,
    mode,
    level(),
    notation,
    fresh,
    retry?.targets,
    last?.id === current.id ? last.targets : [],
  )
  stage = 0
  hint = false
  guessed = []
  finished = false
  $('clue').hidden = true
  $('feedback').hidden = true
  $('feedback').replaceChildren()
  $('answerBlock').hidden = false
  $('hint').disabled = false
  $('hint').hidden = $('skip').hidden = false
  for (const name of ['function', 'figures']) {
    const unavailable =
      current.chords.some((c) => !c[name]) ||
      (mode === 'chord' &&
        (q.answers.some((c) => !c[name]) || new Set(q.answers.map((c) => c[name])).size !== q.answers.length))
    $('notation').querySelector('[value="' + name + '"]').disabled = unavailable
    if (unavailable && notation === name) q.notation = notation = 'roman'
  }
  $('notation').value = notation
  $('notationText').textContent = labels[notation]
  $('notationLabel').hidden = mode === 'model'
  counters()
  setPlayer(current)
  task()
  if (current.recording && ['recordings', 'romantic'].includes(collection)) listen(false)
}

function symbol(c) {
  const value = c[q.notation]
  if (q.notation === 'function') return esc(value)
  if (q.notation === 'figures') {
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
function sequence() {
  const { chords } = current
  const choir = current.texture === 'satb'
  const columns = chords.length <= 8 ? chords.length : Math.ceil(chords.length / 2)
  $('sequence').style.setProperty('--count', columns)
  $('sequence').className = [
    chords.length > 5 ? 'dense' : '',
    chords.length > 8 ? 'long' : '',
    choir ? 'chorale' : '',
  ].join(' ')
  const modulates = chords.some((c) => c.key !== current.key)
  $('sequence').innerHTML = chords
    .map((c, i) => {
      const target = q.targets.indexOf(i)
      const hidden = !finished && (mode === 'model' || target >= stage)
      const focus = mode === 'chord' && target === stage && !finished
      const status =
        target < 0
          ? ''
          : finished
            ? guessed[target] === c.name
              ? 'right'
              : 'wrong'
            : target < stage
              ? 'entered'
              : focus
                ? 'gap'
                : 'future'
      const shown = !finished && status === 'entered' ? q.answers.find((a) => a.name === guessed[target]) : c
      const primary = hidden ? (mode === 'model' ? icon('sound', 21) : '?') : symbol(shown)
      const bassClue = hidden && mode === 'model' && q.level === 1
      const showName = !hidden && (settings.names || finished)
      const desc = 'Play chord ' + (i + 1) + (hidden ? '' : ', ' + shown.name + ', ' + shown[q.notation])
      return `<button class="cell ${status}" aria-label="${esc(desc)}" title="${esc(desc)}" data-index="${i}">
      ${
        modulates && (!i || chords[i - 1].key !== c.key)
          ? '<span class="localKey">' + esc(keyName(c.key)) + '</span>'
          : ''
      }
      ${choir && !hidden && (target < 0 || finished) ? staff(c) : ''}
      <span class="symbol">${primary}</span>${
        showName
          ? '<span class="name">' + esc(shown.name) + '</span>'
          : bassClue
            ? '<span class="name">Bass ' + esc(c.bass) + '</span>'
            : ''
      }
      ${target >= 0 && finished ? icon(status === 'right' ? 'check' : 'close', 17) : ''}</button>`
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
  $('question').textContent = model
    ? 'Which Satzmodell do you hear?'
    : multiple
      ? 'Find the missing chords'
      : 'Which chord is missing?'
  $('instruction').textContent = model
    ? 'Choose a pattern'
    : multiple
      ? 'Choose chord ' + (stage + 1) + ' of ' + q.targets.length
      : 'Choose a chord'
  if (!model && current.chords.some((c) => c.key !== current.key))
    $('instruction').textContent += ' · ' + keyName(q.expected.key)
  sequence()
  $('answers').className = model ? 'models' : ''
  $('answers').innerHTML = q.answers
    .map(
      (c, i) => `<button class="answer" data-option="${i}"><kbd>${i + 1}</kbd>
    <span class="symbol">${model ? esc(c) : symbol(c)}</span>
    ${!model && settings.names ? '<span class="name">' + esc(c.name) + '</span>' : ''}</button>`,
    )
    .join('')
  for (const btn of $('answers').children) btn.onclick = () => answer(Number(btn.dataset.option))
  $('shortcuts').innerHTML =
    '<span><kbd>Space</kbd> Play / pause</span><span><kbd>1</kbd>–<kbd>4</kbd> Answer</span><span><kbd>H</kbd> Hint</span>'
}
function showHint() {
  if (finished || hint) return
  hint = true
  $('hint').disabled = true
  const clue =
    mode === 'model'
      ? models[current.model]
      : q.targets
          .map((i) => {
            const c = current.chords[i]
            return (
              'Chord ' +
              (i + 1) +
              ' has ' +
              c.bass +
              ' in the bass and ' +
              (c.names.length + Number(!!c.pedal && !c.names.includes(c.bass))) +
              ' distinct notes.'
            )
          })
          .join(' ')
  $('clue').textContent = clue + '  ·  Half XP'
  $('clue').hidden = false
}
function answer(index) {
  if (finished || index >= q.answers.length) return
  const skip = index === -1
  const option = q.answers[index]
  const model = mode === 'model'
  if (!skip) {
    guessed.push(model ? option : option.name)
    if (!model && stage + 1 < q.targets.length) {
      stage++
      sequence()
      $('instruction').textContent = 'Choose chord ' + (stage + 1) + ' of ' + q.targets.length
      if (current.chords.some((c) => c.key !== current.key))
        $('instruction').textContent += ' · ' + keyName(q.expected.key)
      return
    }
  }
  finished = true
  const correct =
    !skip &&
    (model ? option === q.expected : q.targets.every((i, j) => current.chords[i].name === guessed[j]))
  const result = {
    mode,
    id: current.id,
    title: current.title,
    model: current.model,
    targets: q.targets,
    correct,
    hint,
    skip,
    level: q.level,
  }
  result.points = record(stats, result, settings.difficulty === '0')
  results.push(result)
  save('stats', stats)
  counters()
  sequence()
  $('hint').hidden = $('skip').hidden = $('answerBlock').hidden = $('clue').hidden = true
  const solution = model ? current.model : q.targets.map((i) => current.chords[i][q.notation]).join(' → ')
  const guessLabels = model
    ? guessed
    : guessed.map((name) => q.answers.find((c) => c.name === name)[q.notation])
  const lead = correct
    ? 'Correct!  +' + result.points + ' XP'
    : skip
      ? 'Skipped · Solution'
      : 'You chose ' + guessLabels.join(' → ') + ' · Solution'
  const status = correct ? 'success' : 'review'
  $('feedback').className = status
  $('feedback').innerHTML = `<div><strong>${icon(correct ? 'check' : 'music')} ${esc(lead)} · ${esc(
    solution,
  )}</strong>
    <p>${esc(current.explanation)}</p></div>
    <button class="primary" id="next">${results.length >= sessionSize ? 'See results' : 'Next puzzle'} ${icon(
      'arrow',
    )}</button>`
  $('feedback').hidden = false
  $('feedback').scrollIntoView({ block: 'nearest' })
  $('next').onclick = next
  $('next').focus({ preventScroll: true })
  $('shortcuts').innerHTML =
    '<span><kbd>Space</kbd> Play / pause</span><span><kbd>Enter</kbd> Continue</span>'
}
function next() {
  if (!finished) return
  if (results.length < sessionSize) {
    begin()
    $('practice').scrollIntoView({ block: 'start' })
  } else {
    pause(true)
    closeVideo()
    $('game').hidden = true
    $('summary').hidden = false
    const missed = results.filter((r) => !r.correct)
    $('summary').innerHTML = `<div class="eyebrow">Session complete</div><h1>${
      sessionSize - missed.length
    } of ${sessionSize} correct</h1>
      <h3>+${results.reduce((a, r) => a + r.points, 0)} XP earned</h3>${historyList(results)}
      <div class="actions">${
        missed.length ? '<button id="review">Review missed puzzles</button>' : ''
      }<button class="primary" id="again">Play again ${icon('arrow')}</button></div>`
    $('again').onclick = () => reset()
    if ($('review'))
      $('review').onclick = () => {
        review = missed
        sessionSize = missed.length
        results = []
        begin()
      }
  }
}
function reset(piece) {
  sessionSize = roundSize
  review = []
  results = []
  begin(piece)
}

$('hint').onclick = showHint
$('skip').onclick = () => answer(-1)
$('notation').onchange = () => {
  settings.notation = $('notation').value
  save('settings', settings)
  q.notation = settings.notation
  $('notationText').textContent = labels[q.notation]
  task()
}
for (const button of document.querySelectorAll('[data-mode]'))
  button.onclick = () => {
    if (mode === button.dataset.mode) return
    mode = button.dataset.mode
    if (mode === 'model' && !pieces.some((p) => p.model)) practiceGroup('classical')
    else reset()
    if (location.hash.startsWith('#practice/') || location.hash.startsWith('#song/'))
      history.replaceState(null, '', '#practice')
  }

function dialog(title, content) {
  closeVideo()
  pause()
  modal.innerHTML = `<div class="dialogHead"><h2 id="modalTitle">${esc(
    title,
  )}</h2><button class="icon" aria-label="Close">${icon('close')}</button></div>${content}`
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
function preferences() {
  dialog(
    'Practice settings',
    `<h3>Difficulty</h3><div class="options">${levels
      .map(
        (label, i) =>
          `<button data-level="${i}" aria-pressed="${settings.difficulty == i}">${label}</button>`,
      )
      .join('')}</div>
    <p>Adaptive starts with one missing chord. Three unassisted wins unlock a harder level. Mistakes bring easier puzzles back. Advanced rounds can hide two chords. In Satzmodelle, the bass clues disappear after Foundation.</p>
    <label class="check"><input type="checkbox" id="showNames" ${
      settings.names ? 'checked' : ''
    }> Show chord names under the analysis</label>
    <hr><h3>How to play</h3><p>Play the excerpt, then choose the missing harmony or the pattern you hear. Tap a chord in the progression to hear it alone. For two gaps, fill the highlighted one first.</p>
    <p>Earn 20, 30 or 40 XP per puzzle. Hints halve the reward. A miss or skip breaks your streak. Progress is saved in this browser.</p>
    <p class="small">Salamander Grand Piano by <a href="https://github.com/Tonejs/audio/tree/master/salamander" target="_blank" rel="noopener">Alexander Holm</a> · <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a>. Samples are repitched and mixed during playback.</p>`,
  )
  for (const btn of modal.querySelectorAll('[data-level]'))
    btn.onclick = () => {
      settings.difficulty = btn.dataset.level
      save('settings', settings)
      modal.close()
      if (finished) counters()
      else {
        review = []
        sessionSize = roundSize
        begin(current)
      }
    }
  $('showNames').onchange = (e) => {
    settings.names = e.target.checked
    save('settings', settings)
    if (!finished) task()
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
  dialog(
    p.title,
    `<h3>${esc(p.composer)}</h3><p>${esc(p.work)} · ${esc(keyName(p.key))} · ${p.bpm} BPM</p>
    <p>${
      p.texture === 'satb'
        ? 'The staves show the four pitches at each chord onset. Select a voice to hear its line. ' +
          (p.parts
            ? 'The piano also plays the moving notes between these attacks.'
            : 'This is a four-part harmonic reduction.')
        : p.texture === 'prelude'
          ? 'The piano plays the arpeggios of the opening four bars.'
          : 'The piano plays a harmonic reduction. The original rhythm and texture may differ.'
    }</p>
    ${
      r
        ? `<div id="recording"><button id="listen" class="primary">${icon('play', 15)} Hear recording · ${
            r.end - r.start
          }s</button></div>
      <p class="small"><a href="${yt}" target="_blank" rel="noopener">${esc(r.by)} on YouTube ${icon(
        'external',
        14,
      )}</a> · ${r.start}–${r.end} s</p>`
        : ''
    }
    ${
      s
        ? `<p>Analysis · <a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)} ${icon(
            'external',
            14,
          )}</a></p>`
        : ''
    }
    ${
      s?.license === 'https://creativecommons.org/licenses/by-nc-sa/3.0/' && Array.isArray(s.annotators)
        ? '<p class="small">Adapted from annotations by ' +
          esc(s.annotators.join(', ')) +
          '. <a href="https://creativecommons.org/licenses/by-nc-sa/3.0/" target="_blank" rel="noopener">CC BY-NC-SA 3.0</a></p>'
        : ''
    }
    ${
      s?.urls?.song && /^https:\/\/www\.hooktheory\.com\//.test(s.urls.song)
        ? '<p><a href="' +
          esc(s.urls.song) +
          '" target="_blank" rel="noopener">Original TheoryTab ' +
          icon('external', 14) +
          '</a></p>'
        : ''
    }
    ${
      s?.license === 'https://creativecommons.org/licenses/by/4.0/'
        ? '<p class="small">Adapted four-part reduction · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a></p>'
        : ''
    }
    ${s?.encoding ? '<p class="small">Score · ' + esc(s.encoding) + '</p>' : ''}
    ${
      p.texture === 'satb'
        ? '<p class="small"><a href="https://themusicarcade.com/chorale-ears.html" target="_blank" rel="noopener">Explore The Music Arcade’s Chorale Ear Trainer ' +
          icon('external', 13) +
          '</a></p>'
        : ''
    }
    <hr><button class="plain" id="export">${icon('download')} Export excerpt as JSON</button>`,
  )
  if (r)
    $('listen').onclick = () => {
      $('recording').innerHTML = performancePlayer(r)
    }
  $('export').onclick = () => download([p], p.id)
}
$('detailsButton').onclick = () => details(current)
$('performance').onclick = () => listen()

function repertoire() {
  const repertoirePieces = [...imported, ...library]
  $('repertoire').innerHTML = `<div class="pageHead"><h1>Repertoire</h1><div class="actions">
    <button id="import">${icon('upload', 17)} Import</button>
    <button id="download">${icon('download', 17)} Export</button></div></div>
    <div class="filters">
    <select id="subset" aria-label="Collection"><option value="">All collections</option>
    ${['expansion', 'bach', 'satb', 'recordings', 'romantic', 'imported']
      .filter((g) => groups[g]?.length)
      .map((g) => '<option value="' + g + '">' + groupNames[g] + '</option>')
      .join('')}</select>
    <input type="search" id="search" placeholder="Search works, composers, or patterns" aria-label="Search repertoire">
    <select id="period" aria-label="Period"><option value="">All periods</option>${[
      ...new Set(repertoirePieces.map((p) => p.period)),
    ]
      .map((p) => '<option>' + esc(p) + '</option>')
      .join('')}</select>
    <select id="type" aria-label="Exercise type"><option value="chord">Missing chords</option><option value="model">Satzmodelle</option></select></div>
    <div class="repertoireLinks"><a href="#songs">${icon(
      'search',
      16,
    )} Search HookTheory</a><button class="plain" id="practiceFiltered">Practice selection ${icon(
      'play',
      14,
    )}</button></div>
    <div id="rows"></div>
    <p class="small learning">Further listening · <a href="https://www.gmajormusictheory.org/Listening/progressions/Progressions.html" target="_blank" rel="noopener">G Major Music Theory</a> · <a href="https://openmusic.academy/docs/knLez34g2TU49obiYFoJpD" target="_blank" rel="noopener">Bruckner at Open Music Academy</a> · <a href="https://themusicarcade.com/chorale-ears.html" target="_blank" rel="noopener">The Music Arcade</a></p>`
  $('type').value = mode
  function list() {
    const search = $('search').value.toLowerCase().trim()
    const period = $('period').value
    const type = $('type').value
    const subset = $('subset').value
    const matches = (subset ? groups[subset] : repertoirePieces).filter(
      (p) =>
        (!period || p.period === period) &&
        (type === 'chord' || p.model) &&
        [p.title, p.composer, p.work, p.model, p.key].join(' ').toLowerCase().includes(search),
    )
    $('rows').innerHTML =
      '<p class="eyebrow">' +
      matches.length +
      ' excerpts</p>' +
      matches
        .map(
          (p, i) =>
            `<div class="row"><button class="entry" data-start="${i}"><span class="circle">${icon(
              'play',
              16,
            )}</span>
      <span><b>${esc(p.title)}</b><small>${esc(p.composer)} · ${esc(p.work)}</small></span></button>
      <span class="tag">${esc(keyName(p.key))}</span><span class="tag">${
        type === 'model' ? esc(p.model) : levels[p.level]
      }</span>
      <button class="icon" aria-label="Details for ${esc(p.title)}" data-detail="${i}">${icon(
        'info',
      )}</button></div>`,
        )
        .join('')
    for (const btn of document.querySelectorAll('[data-start]'))
      btn.onclick = () => {
        mode = type
        const item = matches[btn.dataset.start]
        const group =
          subset || (imported.includes(item) ? 'imported' : item.texture === 'satb' ? 'bach' : 'classical')
        practiceGroup(group, item)
        location.hash = 'practice'
      }
    for (const btn of document.querySelectorAll('[data-detail]'))
      btn.onclick = () => details(matches[btn.dataset.detail])
    $('practiceFiltered').disabled = !matches.length
    $('practiceFiltered').onclick = () => {
      groups.selection = matches
      groupNames.selection = 'Selection'
      mode = type
      practiceGroup('selection')
      location.hash = 'practice'
    }
    $('download').disabled = !matches.length
    $('download').onclick = () => download(matches, 'stufen')
  }
  $('subset').onchange = $('period').onchange = $('type').onchange = $('search').oninput = list
  list()
  $('import').onclick = () => {
    dialog(
      'Import excerpts',
      `<p>Open a Stufen JSON pack for this tab. The file stays on this device. Export an excerpt to see the format.</p>
      <p>For Sheet Sage HookTheory files, use the <a target="_blank" rel="noopener" href="https://github.com/MUK-Labs/Stufen#hooktheory">local converter</a> first.</p>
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
          '<p role="status">Added ' + fresh.length + ' excerpts. Existing IDs were kept.</p>',
        )
      } catch (error) {
        if ($('fileStatus')) $('fileStatus').textContent = error.message
      }
    }
  }
}

function historyList(list) {
  return list
    .map((r) => {
      const p = pieces.find((p) => p.id === r.id)
      return `<div class="row"><span class="circle ${r.correct ? 'won' : 'missed'}">${icon(
        r.correct ? 'check' : r.skip ? 'skip' : 'close',
      )}</span>
      <span><b>${esc(p?.title || r.title || r.id)}</b><small>${modeLabel[r.mode]} · ${
        levels[r.level]
      }</small></span>
      <span class="score">+${r.points} XP</span></div>`
    })
    .join('')
}
function progress() {
  $('progress').innerHTML = `<h1>Progress</h1><div class="stats">
    ${[
      ['Total XP', stats.xp],
      ['Puzzles played', stats.total],
      ['Accuracy', stats.total ? Math.round((100 * stats.correct) / stats.total) + '%' : '—'],
      ['Best streak', stats.best],
    ]
      .map(([l, v]) => '<div><b>' + v + '</b>' + l + '</div>')
      .join('')}
    </div><h2>Adaptive levels</h2>${Object.keys(modeLabel)
      .map(
        (m) => `<p class="row"><b>${modeLabel[m]}</b>
      <span class="score">${levels[levelFor(stats, m, 0)]}</span><progress max="9" value="${
        1 + stats.skill[m]
      }" aria-label="${modeLabel[m]}"></progress></p>`,
      )
      .join('')}
    <h2>Recent puzzles</h2>${
      historyList(stats.history.slice(0, 10)) || '<p>Complete a puzzle to see your results here.</p>'
    }
    <p class="small">Progress is stored in this browser.</p>`
}
async function route() {
  const token = ++generation
  pause()
  if (view === 'practice' && location.hash !== '#practice') closeVideo()
  const pages = ['practice', 'repertoire', 'songs', 'progress']
  const [path, params] = location.hash.slice(1).split('?')
  const [page, set] = path.split('/')
  view = pages.includes(page) ? page : 'practice'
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
        $('pending').hidden = false
      }
      await songsReady()
      if (token !== generation) return
      $('pending').hidden = true
      $(view).hidden = false
    }
    if (view === 'songs')
      songView(
        catalogue,
        (passages, index) => {
          location.hash = 'song/' + passages[index].id
        },
        new URLSearchParams(params).get('q') || '',
      )
    if (page === 'song') {
      const hit = catalogue.entries.find((e) => e.passages.some((p) => p.id === set))
      if (!hit) throw Error('This song passage is unavailable')
      groups.song = hit.passages
      mode = 'chord'
      practiceGroup(
        'song',
        hit.passages.find((p) => p.id === set),
      )
    }
    if (view === 'practice' && page !== 'song' && set && Object.hasOwn(groups, set) && groups[set]?.length) {
      mode = 'chord'
      practiceGroup(set)
    }
    if (view === 'repertoire') repertoire()
    if (view === 'progress') progress()
  } catch (e) {
    if (token !== generation) return
    $('pending').hidden = true
    if (view === 'songs') $('songs').textContent = ''
    $('error').textContent = e.message + '. Reload to try again.'
    $('error').hidden = false
  }
}
document.addEventListener('keydown', (e) => {
  if (
    view !== 'practice' ||
    $('practice').hidden ||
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
  } else if (e.key === 'Enter' && finished && !e.target.closest('button,a')) next()
  else if (e.key.toLowerCase() === 'h') showHint()
  else if (/^[1-4]$/.test(e.key)) answer(Number(e.key) - 1)
})
try {
  const [core, expansion, romantic, bc, satb] = await Promise.all(
    ['repertoire', 'expansion', 'romantic', 'bach', 'chorales'].map(async (name) =>
      readPack(await fetchData(name)),
    ),
  )
  const bach = [...satb, ...bc]
  const recordings = [...core.filter((p) => p.recording), ...romantic]
  pieces = [...core, ...expansion, ...romantic, ...satb]
  library = [...pieces, ...bc]
  groups = { classical: pieces, expansion, romantic, recordings, bach, satb, imported }
  begin()
  window.addEventListener('hashchange', route)
  route()
} catch (error) {
  $('practice').hidden = true
  $('error').hidden = false
  $('error').textContent = 'Could not load the repertoire. Refresh to try again. ' + error.message
  console.error(error)
}
