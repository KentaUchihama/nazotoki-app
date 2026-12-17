import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import type { Question } from '../src/Cards.tsx'
import { advance, current, hint, historyOf, restore, reveal, type State } from '../src/game.ts'
import { scenes } from '../src/story.ts'

const experiment = scenes.find((s) => s.id === 'experiment')!
const active: State = {
  schemaVersion: 2,
  currentEventId: experiment.id,
  shown: experiment.messages.length,
  results: { Q01: 'solved', Q02: 'solved' },
  hints: {},
  q02: null,
}
const resume = (state: State) => restore(JSON.stringify(state))

// Decode the two actual SVG rotations and the shape of the mark. The app
// needs no kana table or example answers in the client.
function decode(svg: string) {
  const hand = (kind: string) => {
    const match = svg.match(new RegExp(`class="clock-${kind}" transform="rotate[(]([0-9]+)[)]"`))
    assert.ok(match)
    const n = Number(match[1]) / 30
    assert.ok(Number.isInteger(n) && n > 0 && n <= 12)
    return n
  }
  const short = hand('short')
  const long = hand('long')
  const mark = svg.includes('<circle class="clock-circle"')
    ? '\u309a'
    : svg.includes('<path class="clock-strokes"')
      ? '\u3099'
      : ''
  if (short === 11) {
    assert.equal(long, 12)
    assert.equal(mark, '')
    return 'ん'
  }
  const table = [
    'あいうえお',
    'かきくけこ',
    'さしすせそ',
    'たちつてと',
    'なにぬねの',
    'はひふへほ',
    'まみむめも',
    'や ゆ よ',
    'らりるれろ',
    'わ   を',
  ]
  const kana = table[short - 1]?.[long - 1]
  assert.ok(kana?.trim())
  return (kana + mark).normalize('NFC')
}

test('Q03 実画面の針と記号を解読し、文字盤と挿絵・キーワード欄を確認する', async (t) => {
  const server = await createServer({
    configFile: false,
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  })
  t.after(() => server.close())
  const { Question: View } = (await server.ssrLoadModule('/src/Cards.tsx')) as {
    Question: typeof Question
  }
  assert.equal(experiment.action.type, 'puzzle')
  const p = experiment.action.question
  const render = (state: State) =>
    renderToStaticMarkup(createElement(View, { p, state, getHint: () => {}, submit: () => false }))
  const html = render(active)
  assert.doesNotMatch(
    html,
    /仮問題|試作用に解答|ぷりん|めがね|プリン|メガネ|でんぱ|電波|五十音|class="hint"/,
  )
  assert.match(html, /時計を拡大/)
  assert.match(html, /<input id="answer"/)
  const rows = html.split('class="clock-row"').slice(1)
  assert.equal(rows.length, 3)
  assert.match(rows[0], /<img [^>]*alt="[^"]*カラメル/)
  assert.match(rows[1], /<img [^>]*alt="[^"]*レンズ/)
  assert.match(rows[2], /？？？/)
  const words = rows.map((row) => {
    const clocks = row.match(/<svg class="cipher-clock".*?<\/svg>/g)!
    assert.equal(clocks.length, 3)
    for (const clock of clocks) {
      const numbers = Array.from(clock.matchAll(/<text [^>]*>(\d+)<\/text>/g), (m) => +m[1])
      assert.deepEqual(numbers, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
    }
    return clocks.map(decode).join('')
  })
  assert.deepEqual(words, ['ぷりん', 'めがね', 'でんぱ'])
  assert.equal(words[2], p.answer)
  let state = active
  assert.equal(p.hints.length, 4)
  for (let level = 1; level <= 4; level++) {
    state = resume(hint(state))
    assert.equal(state.hints.Q03, level)
    const view = render(state)
    p.hints.forEach((text, i) => assert.equal(view.includes(text), i < level))
  }
  assert.deepEqual(hint(state), state)
})

test('Q03 取材手帳の後にキーワードだけで解け、発見から英国の試験機の会話へ進む', () => {
  const state = resume(active)
  assert.ok(historyOf(state).docs.includes('notes'))
  assert.equal(historyOf(state).puzzles.at(-1)?.id, 'Q03')
  for (const text of ['', 'でんは', 'ぷりん', 'めがね', '電波塔']) {
    assert.equal(advance(state, { type: 'answer', text }), state)
  }
  for (const text of ['でんぱ', 'デンパ', '電波']) {
    const solved = resume(advance(state, { type: 'answer', text }))
    assert.equal(solved.results.Q03, 'solved')
    assert.equal(solved.shown, 0)
    assert.equal(current(solved).id, 'memory')
    const last = historyOf(solved).threads[1].at(-1)
    assert.equal(last?.type, 'narration')
    assert.match(last.text, /電波/)
    const next = historyOf(reveal(solved)).threads[1].at(-1)
    assert.equal(next?.type, 'message')
    assert.match(next.text, /英国から持ち込まれた試験機/)
  }
})
