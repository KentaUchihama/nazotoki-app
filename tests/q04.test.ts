import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import type { Question, Paper } from '../src/Cards.tsx'
import { advance, current, hint, historyOf, ready, restore, reveal, type State } from '../src/game.ts'
import {
  initialCargo,
  placeTag,
  removeTags,
  seals,
  signals,
  tags,
  tagById,
  toggleSail,
  tray,
  type Tag,
  type CargoDraft,
} from '../src/cargo/tags.ts'

const morse = ['-----', '.----', '..---', '...--', '....-', '.....', '-....', '--...', '---..', '----.']
const correct = ['T01', 'T02', 'T03', 'T04'] as const
const decoy = ['T05', 'T06', 'T07', 'T08'] as const
const arrange = (ids: readonly Tag['id'][]) => ids.reduce(placeTag, initialCargo())
const saved = (state: State) => restore(JSON.stringify(state))
const active: State = {
  schemaVersion: 2,
  currentEventId: 'box',
  shown: 4,
  results: { Q01: 'solved', Q02: 'solved', Q03: 'solved' },
  hints: {},
  q04: initialCargo(),
}
const submit = (state: State, text: string) => advance(state, { type: 'answer', text })

test('Q04 指定の荷札と全43,680順列を検証し、印・マスト・横桁で唯一の船を特定する', () => {
  assert.equal(tags.length, 16)
  assert.equal(tagById.size, 16)
  assert.deepEqual(signals, morse)
  assert.equal(tray.join(' '), 'T07 T13 T01 T15 T05 T09 T04 T11 T02 T16 T06 T08 T12 T03 T14 T10')
  assert.deepEqual(
    tags.map((t) => t.id + ':' + t.yards + t.left + t.right + morse.indexOf(t.code)),
    [
      'T01:6SA0',
      'T02:6AB7',
      'T03:6BC1',
      'T04:0CT3',
      'T05:6SD8',
      'T06:5DF9',
      'T07:6FG4',
      'T08:0GT6',
      'T09:6AD2',
      'T10:6BF5',
      'T11:6FT8',
      'T12:6CG4',
      'T13:0DB5',
      'T14:0AF6',
      'T15:0BG2',
      'T16:0SC4',
    ],
  )
  const connected: Tag[][] = []
  let count = 0
  for (const a of tags)
    for (const b of tags)
      for (const c of tags)
        for (const d of tags) {
          const line = [a, b, c, d]
          if (new Set(line.map((t) => t.id)).size !== 4) continue
          count++
          if (
            a.left === 'S' &&
            a.right === b.left &&
            b.right === c.left &&
            c.right === d.left &&
            d.right === 'T'
          )
            connected.push(line)
        }
  assert.equal(count, 43680)
  assert.equal(connected.length, 9)
  const matching = connected.filter((line) =>
    line.every((t, i) => t.mast === (i === 3 ? 'fore-and-aft' : 'square')),
  )
  assert.equal(matching.length, 2)
  const winners = matching.filter((line) => line.every((t, i) => t.yards === [6, 6, 6, 0][i]))
  assert.equal(winners.length, 1)
  const [winner] = winners
  const readSeals = (line: Tag[]) => line.map((t) => seals[t.left]).join('')
  assert.deepEqual(
    winner.map((t) => t.id),
    correct,
  )
  assert.equal(readSeals(winner), 'ほをはれ')
  assert.equal(winner.map((t) => morse.indexOf(t.code)).join(''), '0713')
  const other = matching.find((line) => line !== winner)!
  assert.deepEqual(
    other.map((t) => t.id),
    decoy,
  )
  assert.deepEqual(
    other.map((t) => t.yards),
    [6, 5, 6, 0],
  )
  assert.equal(readSeals(other), 'ほどいて')
})

test('Q04 誤配置の開閉、重複禁止、取り消し、並べ直し、復元と破損時の進行保持', () => {
  const first = placeTag(initialCargo(), 'T15')
  assert.equal(placeTag(first, 'T15'), first)
  let draft = toggleSail(first, 0)
  assert.deepEqual(toggleSail(draft, 0), first)
  draft = placeTag(draft, 'T06')
  draft = toggleSail(draft, 1)
  draft = placeTag(draft, 'T12')
  draft = { ...placeTag(draft, 'T01'), keyword: '０７' }
  assert.equal(placeTag(draft, 'T16'), draft)
  const state = saved({ ...active, q04: draft })
  assert.deepEqual(state.q04, draft)
  assert.deepEqual(removeTags(draft).placed, draft.placed.slice(0, 3))
  assert.deepEqual(removeTags(draft, true), { ...initialCargo(), keyword: '０７' })
  for (const placed of [
    null,
    [{}, {}],
    Array(5).fill(draft.placed[0]),
    [draft.placed[1], draft.placed[1]],
    [{ id: 'T50', open: true }],
    [{ id: 'T05', open: 1 }],
  ]) {
    const restored = restore(JSON.stringify({ ...state, q04: { ...draft, placed } }))
    assert.deepEqual(restored, { ...active, q04: { ...initialCargo(), keyword: '０７' } })
  }
})

test('Q04 貨物番号は先頭ゼロを含む4桁。初期状態・途中・ダミー・帆の状態によらず進む', () => {
  for (const q04 of [
    initialCargo(),
    arrange(['T16']),
    arrange(correct),
    toggleSail(arrange(decoy), 1),
  ]) {
    const state = { ...active, q04 }
    for (const text of [
      '',
      '713',
      '00713',
      '07130',
      '07 13',
      '０７１４',
      '8946',
      'きしゃみち',
      '汽車道',
      'ほをはれ',
    ]) {
      assert.equal(submit(state, text), state)
    }
    for (const text of ['0713', '０７１３', '0７1３']) {
      let done = saved(submit(state, text))
      assert.equal(done.results.Q04, 'solved')
      assert.equal(done.currentEventId, 'transfer')
      assert.equal(done.shown, 0)
      assert.deepEqual(done.q04, q04)
      assert.match(JSON.stringify(historyOf(done).threads.at(-1)!.at(-1)), /木箱の貨物番号だった/)
      while (!ready(done)) {
        assert.equal(historyOf(done).docs.includes('handover'), done.shown >= 3)
        done = saved(reveal(done))
      }
      assert.equal(current(done).action.type, 'nextChapter')
      const next = saved(advance(done, { type: 'nextChapter' }))
      assert.equal(next.currentEventId, 'to-rail')
      assert.equal(historyOf(next).locations.at(-1), 'rail')
      assert.equal(historyOf(next).docs.at(-1), 'handover')
    }
  }
  let requested = active
  for (let i = 1; i <= 6; i++) {
    requested = saved(hint(requested))
    assert.equal(requested.hints.Q04, Math.min(i, 5))
  }
})

test('Q03正解と試作スキップのどちらでも目的地の前に手紙を受け取る', () => {
  const q3: State = {
    schemaVersion: 2,
    currentEventId: 'experiment',
    shown: 6,
    results: { Q01: 'solved', Q02: 'solved' },
    hints: {},
    q02: null,
  }
  for (let state of [submit(q3, 'でんぱ'), advance(q3, { type: 'skip' })]) {
    while (!ready(state)) {
      assert.ok(!historyOf(state).docs.includes('cipherLetter'))
      assert.ok(!historyOf(state).locations.includes('dock1'))
      state = saved(reveal(state))
    }
    assert.equal(historyOf(state).docs.at(-1), 'cipherLetter')
    assert.equal(historyOf(state).locations.at(-1), 'dock1')
    state = advance(state, { type: 'arrive' })
    while (!ready(state)) state = saved(reveal(state))
    assert.equal(historyOf(state).puzzles.at(-1)?.id, 'Q04')
    assert.ok(!historyOf(state).docs.includes('handover'))
    assert.doesNotMatch(JSON.stringify(current(state).messages), /日本丸/)
  }
})

test('Q04 旧版で開いた地図、問題、引渡証、結果を維持し、二重に既読位置を動かさない', () => {
  for (const [currentEventId, shown, expected] of [
    ['memory', 6, 6],
    ['memory', 7, 10],
    ['box', 1, 4],
    ['transfer', 0, 0],
    ['transfer', 1, 3],
    ['transfer', 2, 4],
    ['transfer', 3, 5],
    ['to-rail', 1, 1],
  ] as const) {
    const complete = currentEventId === 'transfer' || currentEventId === 'to-rail'
    for (const result of ['solved', 'skipped'] as const) {
      if (shown === 0 && result === 'skipped') continue
      const results = complete ? { ...active.results, Q04: result } : active.results
      const old: State = {
        ...active,
        q04: undefined,
        currentEventId,
        shown,
        results,
        hints: currentEventId === 'memory' ? {} : { Q04: 2 },
      }
      const state = saved(old)
      assert.equal(state.shown, expected)
      assert.deepEqual(state.results, results)
      assert.deepEqual(state.hints, old.hints)
      assert.deepEqual(saved(state), state)
      const history = historyOf(state)
      const received = currentEventId !== 'memory' || shown === 7
      assert.equal(history.locations.includes('dock1'), received)
      assert.equal(history.docs.includes('cipherLetter'), received)
      assert.equal(history.docs.includes('handover'), complete && shown > 0)
      if (currentEventId === 'box' || complete) assert.equal(history.puzzles.at(-1)?.answer, '0713')
    }
  }
})

test('Q04 実際のSVGで16枚の横桁、割印の左右、帆と手紙の符号を照合する', async (t) => {
  const server = await createServer({
    configFile: false,
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  })
  t.after(() => server.close())
  const { Question: View, Paper: Letter } = (await server.ssrLoadModule('/src/Cards.tsx')) as {
    Question: typeof Question
    Paper: typeof Paper
  }
  const p = historyOf(active).puzzles.at(-1)!
  function render(q04: CargoDraft) {
    return renderToStaticMarkup(
      createElement(View, {
        p,
        state: { ...active, q04 },
        getHint: () => {},
        submit: () => false,
        onCargoChange: () => {},
      }),
    )
  }
  const empty = render(initialCargo())
  assert.doesNotMatch(empty, /仮問題|試作用に解答|0713|帆を張る|船首|船尾|T\d\d(?!\d)|class="cargo-signal"/)
  assert.match(empty, /貨物番号（4桁）/)
  const pieces = empty.split('class="cargo-tag"').slice(1)
  assert.equal(pieces.length, 16)
  for (const [index, part] of pieces.entries()) {
    const tag = tagById.get(tray[index])!
    assert.equal(part.match(/class="cargo-yard"/g)?.length ?? 0, tag.yards)
    assert.match(part, /viewBox="0 -25 25 50"/)
    assert.equal(part.includes('viewBox="-25 -25 25 50"'), tag.right !== 'T')
  }
  const symbols = (html: string) =>
    Array.from(html.matchAll(/<g class="cargo-signal"[^>]*>(.*?)<\/g>/g), (m) => m[1])
  const letter = renderToStaticMarkup(createElement(Letter, { id: 'cipherLetter' }))
  assert.doesNotMatch(letter, /Q04|帆の模様|0713/)
  const table = Array.from(letter.matchAll(/<th scope="row">(\d)<\/th><td>(.*?)<\/td>/g), (m) =>
    symbols(m[2]),
  )
  assert.equal(table.length, 10)
  const read = (marks: string[]) => marks.map((m) => (m.startsWith('<circle') ? '.' : '-')).join('')
  assert.deepEqual(table.map(read), morse)
  for (const [ids, word] of [
    [correct, 'ほをはれ'],
    [decoy, 'ほどいて'],
  ] as const) {
    const draft = arrange(ids)
    const closed = render(draft).split('class="cargo-tools"')[0]
    assert.equal(symbols(closed).length, 0)
    assert.equal(closed.match(/viewBox="-25 -25 50 50"/g)?.length, 4)
    assert.equal(Array.from(closed.matchAll(/<text [^>]*>(.)<\/text>/g), (m) => m[1]).join(''), word)
  }
  for (const tag of tags) {
    const open = render(toggleSail(arrange([tag.id]), 0))
    assert.deepEqual(symbols(open), table[morse.indexOf(tag.code)])
  }
})
