import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readPack } from '../src/music.mjs'
import {
  classroomEnabled, classroomURL, classroomPiece, classroomDisplay, classroomGrid, prepareReveal,
  classroomSetURL, classroomSet, slideDestination,
} from '../src/classroom.mjs'
import { carolsEnabled } from '../src/game.mjs'

const base = 'https://example.org/Gradus/'
const pack = (name) => readPack(JSON.parse(readFileSync(new URL('../data/' + name + '.json', import.meta.url))))
const groups = {
  classical: [...pack('repertoire'), ...pack('expansion'), ...pack('romantic'), ...pack('patterns')],
  bach: [...pack('bach'), ...pack('chorales')],
  carols: pack('carols'),
  hooktheory: [{ id: 'ht-test' }],
  imported: [{ id: 'local' }],
}
groups.all = [...groups.classical, ...groups.bach]

test('only an explicit classroom query opens a slide', () => {
  for (const link of ['?classroom', '?classroom=1#practice', '?lang=de&classroom=true#song/ht-test'])
    assert.ok(classroomEnabled(new URL(link, base)))
  for (const link of ['', '?classroom=0', '?classroom=false', '#classroom', '#songs?q=classroom'])
    assert.equal(classroomEnabled(new URL(link, base)), false)
})

test('revealing answers is opt-in and limited to classroom links', () => {
  for (const link of ['?reveal=1', '?classroom', '?classroom&reveal=0', '?classroom#practice?reveal=1'])
    assert.equal(prepareReveal(new URL(link, base), []), undefined)
  for (const link of ['?classroom&reveal', '?classroom=1&reveal=1', '?lang=de&classroom&reveal=true'])
    assert.equal(typeof prepareReveal(new URL(link, base), []), 'function')
})

test('arrows reveal one complete answer at a time, including the accessible label, without wrapping', () => {
  const buttons = groups.classical[0].chords.map((c) => ({
    childNodes: [c.roman, c.name],
    label: c.name,
    getAttribute(name) { return name === 'aria-label' ? this.label : null },
    setAttribute(name, value) { if (name === 'aria-label') this.label = value },
    replaceChildren(...nodes) { this.childNodes = nodes },
  }))
  const answers = buttons.map((b) => b.childNodes)
  const step = prepareReveal(new URL('?classroom=1&reveal=1', base), buttons)
  function check(visible) {
    buttons.forEach((b, i) => {
      assert.deepEqual(b.childNodes, i < visible ? answers[i] : [])
      assert.equal(b.label, i < visible ? answers[i][1] : 'Play chord ' + (i + 1))
    })
  }
  check(0)
  assert.equal(step('ArrowLeft'), false)
  assert.equal(step('Space'), false)
  for (let i = 1; i <= buttons.length; i++) {
    assert.equal(step('ArrowRight'), true)
    check(i)
  }
  assert.equal(step('ArrowRight'), false)
  check(buttons.length)
  for (let i = buttons.length - 1; i >= 0; i--) {
    assert.equal(step('ArrowLeft'), true)
    check(i)
  }
  assert.equal(step('ArrowRight'), true)
  check(1)
})

test('slide links reopen the selected excerpt independently of the current practice session', () => {
  const from = base + '?mode=satzmodelle&code=XMAS#repertoire?pattern=Fonte'
  const settings = { notation: 'figures', names: false }
  for (const p of [...groups.classical, ...groups.bach, ...groups.carols, ...groups.hooktheory]) {
    const url = classroomURL(from, p, groups, 'de', settings)
    assert.ok(classroomEnabled(url))
    assert.equal(url.searchParams.get('lang'), 'de')
    assert.equal(url.searchParams.has('mode'), false)
    assert.equal(carolsEnabled(url), groups.carols.includes(p))
    assert.equal(classroomPiece(url.hash.slice(1), groups), p)
    if (p.chords) {
      const notation = p.events.some((event) => event.pedal) ? 'roman' : 'figures'
      assert.deepEqual(classroomDisplay(url.searchParams, p, {}), { notation, names: false }, p.id)
    }
  }
  assert.equal(classroomURL(from, groups.imported[0], groups, 'de', settings), null)
})

test('default slides are stable and unavailable links never show an unrelated piece', () => {
  assert.equal(classroomPiece('', groups).id, 'bwv846')
  assert.equal(classroomPiece('practice/bach', groups), groups.bach[0])
  for (const path of ['practice/classical/unknown', 'practice/toString', 'practice/missing', 'song/missing'])
    assert.equal(classroomPiece(path, groups), undefined)
})

test('whole collections have short links and single excerpts stay single', () => {
  for (const name of ['all', 'classical', 'bach']) {
    const url = classroomSetURL(base, groups[name], groups, 'en', { notation: 'roman', names: true }, false)
    assert.equal(url.hash, '#practice/' + name)
    assert.equal(url.searchParams.has('reveal'), false)
    assert.equal(classroomSet(url.hash.slice(1), groups), groups[name])
  }
  assert.deepEqual(classroomSet('practice/classical/bwv846', groups), [groups.classical[0]])
  assert.deepEqual(classroomSet('song/ht-test', groups), groups.hooktheory.slice(0, 1))
  assert.deepEqual(classroomSet('practice/toString', groups), [])
})

test('a classroom set preserves selection order, settings and reveal mode across collections', () => {
  const picked = [groups.bach[3], groups.classical[2], groups.bach[1]]
  const settings = { notation: 'figures', names: false }
  const from = base + '?mode=satzmodelle&code=XMAS#repertoire?pattern=Fonte'
  const url = classroomSetURL(from, picked, groups, 'de', settings, true)
  assert.equal(url.hash, '#set/' + picked.map((p) => p.id).join(','))
  assert.equal(url.search, '?classroom=1&lang=de&notation=figures&names=0&reveal=1')
  assert.deepEqual(classroomSet(url.hash.slice(1), groups), picked)
  assert.deepEqual(classroomSet('set/bwv846,op2-3,bwv846', groups).map((p) => p.id), ['bwv846', 'op2-3', 'bwv846'])
  for (const path of ['set/', 'set/bwv846,', 'set/unknown,bwv846', 'set/local', 'set/constructor'])
    assert.deepEqual(classroomSet(path, groups), [])
  assert.equal(classroomSetURL(base, [], groups, 'en', settings, true), null)
  assert.equal(classroomSetURL(base, [...picked, ...groups.imported], groups, 'en', settings, true), null)
})

test('classroom navigation stops at both ends and leaves chord and playback keys alone', () => {
  for (const key of ['Enter', 'End', 'n', 'N']) {
    assert.equal(slideDestination(key, false, 1, 3), 2)
    assert.equal(slideDestination(key, false, 2, 3), 2)
    assert.equal(slideDestination(key, false, 0, 1), undefined)
  }
  assert.equal(slideDestination('Enter', true, 1, 3), 0)
  assert.equal(slideDestination('Enter', true, 0, 3), 0)
  for (const key of ['ArrowRight', 'ArrowLeft', ' ', 'f'])
    assert.equal(slideDestination(key, false, 0, 3), undefined)
})

test('notation and name overrides are local to the slide and incomplete analyses fall back to Roman numerals', () => {
  const settings = { notation: 'function', names: false }
  const display = (query, p = groups.classical[0]) => classroomDisplay(new URLSearchParams(query), p, settings)
  assert.deepEqual(display(''), settings)
  assert.deepEqual(display('notation=figures&names=1'), { notation: 'figures', names: true })
  assert.equal(display('notation=constructor').notation, 'roman')
  assert.equal(display('', { chords: [{ function: null }] }).notation, 'roman')
  assert.deepEqual(settings, { notation: 'function', names: false })
})

test('classroom layouts fit the progression in the available rows at different aspect ratios', () => {
  assert.deepEqual(classroomGrid(4, 1180, 530), { columns: 4, rows: 1 })
  assert.deepEqual(classroomGrid(8, 1180, 530), { columns: 4, rows: 2 })
  for (const [width, height] of [[1180, 530], [940, 565], [350, 600]]) {
    for (let count = 3; count <= 16; count++) {
      const { columns, rows } = classroomGrid(count, width, height)
      assert.ok(columns > 0 && columns <= count)
      assert.equal(rows, Math.ceil(count / columns))
    }
  }
})
