import { t, keyName, pieceTitle } from './i18n.mjs'
import { icon } from './icons.mjs'

// Each door keeps its number and its song across visits and language changes.
const motifs = [
  // Bell, fir, snowflake, quavers, gift, candle, stocking and star.
  'M6 17c0-3 1-3 1-8a5 5 0 0 1 10 0c0 5 1 5 1 8M4 17h16v2H4zM10 21q2 3 4 0M12 2v2',
  'M12 2l6 8h-3l5 5h-4l5 5H3l5-5H4l5-5H6zM12 20v2',
  'M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 3 3-3M9 20l3-3 3 3M3.5 10l4-1-1-4M20.5 14l-4 1 1 4M3.5 14l4 1-1 4M20.5 10l-4-1 1-4',
  'M9 17V6l11-3v11M9 9l11-3M9 17a3.3 2.5-20 1 1-6.2 2A3.3 2.5-20 1 1 9 17M20 14a3.3 2.5-20 1 1-6.2 2A3.3 2.5-20 1 1 20 14',
  'M4 11h16v10H4zM2 7h20v4H2zM12 7v14M12 7Q5 8 6 4t6 3q7 1 6-3t-6 3',
  'M8 20V10h8v10M5 20h14M12 10V8M12 8C8 8 10 4 13 1c0 3 4 7-1 7ZM8 15l8-3M8 19l8-3',
  'M9 3h11v4H9zM10 7v6l-5 2a3.5 3.5 0 1 0 3 6l9-4q2-1 2-4V7M15 18q-2-5 4-5M6 15q4 1 4 5',
  'M12 1l2.2 7.1 5.2-3.5-3.5 5.2L23 12l-7.1 2.2 3.5 5.2-5.2-3.5L12 23l-2.2-7.1-5.2 3.5 3.5-5.2L1 12l7.1-2.2-3.5-5.2 5.2 3.5Z',
]

export function adventDay(date) {
  return date.getMonth() === 11 && date.getDate() <= 24 ? date.getDate() : null
}

export function createCalendar({ songs, stats, levels, roundSize, read, save, esc }) {
  const saved = read('adventDoors', [])
  const opened = new Set(songs.map((p) => p.id).filter((id) => Array.isArray(saved) && saved.includes(id)))
  const solved = (p) => stats.mastery['chord-' + p.id]?.right > 0
  const back = document.createElement('a')
  back.id = 'calendarLink'
  back.href = '#carols'
  const board = document.createElement('section')
  board.id = 'carols'
  back.hidden = board.hidden = true
  document.querySelector('main').prepend(back, board)

  function reveal(id) {
    if (opened.has(id)) return
    opened.add(id)
    save('adventDoors', [...opened])
  }

  function door(p, index, today) {
    const n = index + 1
    const open = opened.has(p.id)
    const star = solved(p) ? `<span class="earned" role="img" aria-label="${t('Solved')}">${icon('star', 17)}</span>` : ''
    const motif = `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${motifs[index % motifs.length]}"/></svg>`
    return `<li class="door${open ? ' open' : ''}" ${today ? 'aria-current="date"' : ''}>
      <a class="doorSong" href="#practice/carols/${p.id}">
        <span class="doorDate">${n} ${star}</span>
        <b>${esc(pieceTitle(p))}</b>
        <small>${esc(keyName(p.key))}<span>${t(levels[p.level])}</span></small>
        ${icon('play', 14)}
      </a>
      <button class="doorFront" ${open ? 'hidden' : ''} aria-label="${t('Open door {n}', { n })}${
        today ? ', ' + t('Today') : ''
      }${star ? ', ' + t('Solved') : ''}">
        ${today ? `<small>${t('Today')}</small>` : motif}
        <span>${n}</span>${star}
      </button>
    </li>`
  }

  function render(view, returnTo) {
    back.hidden = view === 'carols'
    back.innerHTML = icon('books', 16) + t('Advent calendar')
    if (view !== 'carols') return
    const today = adventDay(new Date())
    const exit = new URL(location.href)
    exit.searchParams.delete('code')
    exit.searchParams.delete('XMAS')
    exit.hash = 'practice'
    board.innerHTML = `
      <div class="carolCover">
        <div class="eyebrow">${icon('star', 15)} ${t('Secret collection')}</div>
        <h1>${t('Advent calendar')}</h1>
        <p>${t('Open a door and find the missing chords in a Christmas song.')}</p>
        <a class="primary" href="#practice/carols">${icon('play', 15)} ${t('Mixed round · {n} songs', { n: roundSize })}</a>
      </div>
      <div class="carolProgress">
        <b>${icon('star', 17)} ${t('{n} of {total} solved', { n: songs.filter(solved).length, total: songs.length })}</b>
        <button id="closeDoors" ${opened.size ? '' : 'disabled'}>${icon('repeat', 15)} ${t('Close all doors')}</button>
        <a href="${esc(exit.href)}" aria-label="${t('Exit calendar')}" title="${t('Exit calendar')}">
          <span>${t('Exit calendar')}</span>${icon('close', 16)}
        </a>
      </div>
      <ol class="doors">${songs.map((p, i) => door(p, i, i + 1 === today)).join('')}</ol>`

    const close = board.querySelector('#closeDoors')
    close.onclick = () => {
      opened.clear()
      save('adventDoors', [])
      render('carols')
      board.querySelector('.doorFront').focus()
    }
    board.querySelectorAll('.door').forEach((el, i) => {
      const link = el.querySelector('a')
      const front = el.querySelector('button')
      front.onclick = () => {
        reveal(songs[i].id)
        close.disabled = false
        el.classList.add('open')
        link.focus({ preventScroll: true })
        front.disabled = true
        front.setAttribute('aria-hidden', 'true')
      }
      if (returnTo === songs[i].id && opened.has(returnTo)) link.focus()
    })
  }

  return { render, reveal }
}
