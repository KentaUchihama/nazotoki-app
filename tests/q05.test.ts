import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import type { Question } from '../src/Cards.tsx'
import { advance, current, hint, historyOf, ready, restore, reveal, type State } from '../src/game.ts'
import { documents } from '../src/materials.ts'
import { motionPosition, motionTarget } from '../src/freight/motion.ts'
import {
  contacts,
  initialFreight,
  moveWagon,
  printsAt,
  recordedAt,
  restoreFreight,
  sleepers,
  turnWheel,
  wagonIds,
  wagons,
  type FreightDraft,
} from '../src/freight/wagons.ts'

function run(draft: FreightDraft) {
  return sleepers.map((_, i) => printsAt(draft, i))
}

test('Q05 全108通りを走らせ、左右を区別せず痕跡控と照合し、全配置から文字を抽出する', (t) => {
  assert.deepEqual(recordedAt, [1, 8, 12])
  assert.equal(sleepers.join(''), 'しんいはちれこうごごうみ')
  assert.deepEqual(
    wagonIds.map((id) => wagons[id].cargo),
    ['Y-0321', 'Y-0713', 'Y-0812'],
  )
  assert.ok(documents.handover.body.includes(wagons.乙.cargo))
  const expected = {
    甲: { counts: [2, 2, 1], a: 3, b: 1, positions: [1, 2, 7, 8], word: 'しんこう' },
    乙: { counts: [8, 3, 1], a: 2, b: 4, positions: [3, 5, 9, 11], word: 'いちごう' },
    丙: { counts: [4, 2, 1], a: 1, b: 5, positions: [4, 5, 10, 11], word: 'はちごう' },
  }
  const answers = []
  let checked = 0
  for (const wagon of wagonIds) {
    const counts = [0, 0, 0]
    const matches = []
    for (let a = 0; a < 6; a++) {
      for (let b = 0; b < 6; b++) {
        checked++
        const marks = run({ ...initialFreight(wagon), a, b })
        assert.deepEqual(marks.slice(0, 6), marks.slice(6))
        const positions = marks.flatMap(({ left, right }, i) =>
          left !== 'NONE' && left === right ? [i + 1] : [],
        )
        const word = positions.map((n) => sleepers[n - 1]).join('')
        // Check uniqueness independently of which angles match the document.
        if (word === 'いちごう') answers.push({ wagon, a, b })
        const complete = recordedAt.every((n, j) => {
          const pair = Object.values(marks[n - 1])
            .filter((m) => m !== 'NONE')
            .sort()
          if (pair.join() !== [...wagons[wagon].traces[n]].sort().join()) return false
          counts[j]++
          return true
        })
        if (complete) matches.push({ a, b, positions, word })
      }
    }
    const { counts: expectedCounts, ...solution } = expected[wagon]
    assert.deepEqual(counts, expectedCounts)
    assert.deepEqual(matches, [solution])
    t.diagnostic(`${wagon}: ${counts.join(' → ')} / ${JSON.stringify(matches[0])}`)
  }
  assert.equal(checked, 108)
  assert.deepEqual(answers, [{ wagon: '乙', a: 2, b: 4 }])
})

const freight = { ...initialFreight('乙', 'いち'), a: 2, b: 4, progress: 8 }

test('Q05 乙の全12本の印と次の接地点を検査する。8本目は左だけ、12本目は右だけ', () => {
  const marks = run(freight)
  const left = ['CIRCLE', 'DIAMOND', 'SQUARE', 'CIRCLE', 'DIAMOND', 'NONE']
  const right = ['DIAMOND', 'NONE', 'SQUARE', 'DIAMOND', 'DIAMOND', 'CIRCLE']
  assert.deepEqual(
    marks.map((m) => m.left),
    [...left, ...left],
  )
  assert.deepEqual(
    marks.map((m) => m.right),
    [...right, ...right],
  )
  for (let progress = 0; progress <= 12; progress++) {
    const next = contacts(freight, progress)
    assert.equal(next.left, (14 - progress) % 6)
    assert.equal(next.right, (4 + progress) % 6)
    assert.deepEqual(marks[progress % 12], {
      left: wagons.乙.left[next.left],
      right: wagons.乙.right[next.right],
    })
  }
})

test('Q05 連続回転は0と5をまたいでも同じ向きに進み、指を離すと最寄りの角度に収まる', () => {
  let target = 0
  for (let i = 1; i <= 14; i++) {
    const next = motionTarget(target, (18 - i) % 6, 'wheel')
    assert.equal(next, -i)
    const part = motionPosition(target, next, 150, 'wheel')
    assert.ok(next < part && part < target)
    assert.equal(motionPosition(target, next, 500, 'wheel'), next)
    target = next
  }
  assert.equal(motionTarget(5, 0, 'wheel'), 6)
  assert.equal(motionTarget(-0.73, 5, 'wheel'), -1)
  assert.equal(motionTarget(6.31, 0, 'wheel'), 6)
})

test('Q05 前進と巻き戻しは2周分の距離を保ち、左右の車輪と印が12本を順にたどる', () => {
  for (const [from, to] of [
    [0, 12],
    [12, 0],
  ]) {
    const target = motionTarget(from, to, 'travel')
    const positions = new Set<number>()
    let last = from
    let left = 0
    let right = 0
    for (let ms = 0; ms <= 1300; ms += 10) {
      const distance = motionPosition(from, target, ms, 'travel')
      assert.ok((distance - last) * (to - from) >= 0)
      positions.add(Math.round(distance))
      const prev = contacts(freight, last)
      const next = contacts(freight, distance)
      // Unwrap the fractional contacts on either side of the zero position.
      left += (((prev.left - next.left + 9) % 6) - 3) * 60
      right += (((prev.right - next.right + 9) % 6) - 3) * 60
      last = distance
    }
    assert.equal(last, to)
    assert.equal(positions.size, 13)
    assert.equal(Math.round(left), (to - from) * 60)
    assert.equal(Math.round(right), (from - to) * 60)
  }
  assert.equal(motionPosition(0, 12, 150, 'slider'), 12)
})

test('Q05 移動のスナップ、巻き戻し、初期角度からの回転、貨車変更、破損した下書き', () => {
  assert.equal(moveWagon(freight, 4.49).progress, 4)
  assert.equal(moveWagon(freight, 4.51).progress, 5)
  assert.equal(moveWagon(freight, 14).progress, 12)
  assert.deepEqual(moveWagon(freight, -1), { ...freight, progress: 0 })
  assert.deepEqual(turnWheel(freight, 'left', 1), { ...freight, a: 1, progress: 0 })
  assert.deepEqual(turnWheel(freight, 'right', -2), { ...freight, b: 0, progress: 0 })
  assert.equal(turnWheel(initialFreight(), 'left', 1).a, 5)
  assert.deepEqual(initialFreight('丙', freight.keyword), {
    ...initialFreight(),
    wagon: '丙',
    keyword: 'いち',
  })
  assert.deepEqual(restoreFreight(freight), freight)
  for (const broken of [{ a: 6 }, { b: -1 }, { progress: 13 }, { progress: 1.2 }, { wagon: '丁' }])
    assert.deepEqual(restoreFreight({ ...freight, ...broken } as FreightDraft), initialFreight('甲', 'いち'))
})

const legacy: State = {
  schemaVersion: 2,
  currentEventId: 'rail',
  shown: 2,
  hints: {},
  results: { Q01: 'solved', Q02: 'solved', Q03: 'solved', Q04: 'solved' },
}
function resume(state: State) {
  return restore(JSON.stringify(state))
}

test('Q05 旧版の問題と橋の地図を維持し、新版の同じ行では読み飛ばさない', () => {
  const before = resume({ ...legacy, shown: 1 })
  assert.equal(before.shown, 1)
  assert.equal(resume(reveal(before)).shown, 2)
  const opened = resume({ ...legacy, hints: { Q05: 2 } })
  assert.equal(opened.shown, 4)
  assert.ok(ready(opened))
  assert.deepEqual(opened.q05, initialFreight())
  const edited = { ...opened, q05: freight }
  assert.deepEqual(resume(edited), edited)
  for (const result of ['solved', 'skipped'] as const) {
    const saved = resume({
      ...legacy,
      currentEventId: 'to-bridge',
      shown: 1,
      results: { ...legacy.results, Q05: result },
    })
    assert.equal(saved.shown, 3)
    assert.deepEqual(resume(saved), saved)
    assert.equal(historyOf(saved).locations.at(-1), 'bridge')
    assert.equal(historyOf(saved).puzzles.at(-1)?.answer, 'いちごう')
    assert.doesNotMatch(JSON.stringify(historyOf(saved)), /にふだ|荷札の番号が/)
  }
  const skipped = resume(advance(edited, { type: 'skip' }))
  assert.equal(skipped.results.Q05, 'skipped')
  assert.equal(skipped.shown, 1)
  assert.deepEqual(skipped.q05, freight)
  assert.equal(historyOf(skipped).locations.at(-1), 'rail')
})

test('Q05 引渡証と略図、4段階ヒント、キーワードだけでの進行、発見と橋への到着、Q06', () => {
  let state = resume({ ...legacy, currentEventId: 'to-rail', shown: 1 })
  assert.equal(historyOf(state).docs.at(-1), 'handover')
  state = advance(state, { type: 'arrive' })
  assert.equal(historyOf(state).docs.at(-1), 'route')
  assert.deepEqual(state.q05, initialFreight())
  while (!ready(state)) state = resume(reveal(state))
  for (let i = 1; i <= 5; i++) {
    state = resume(hint(state))
    assert.equal(state.hints.Q05, Math.min(i, 4))
  }
  for (const q05 of [
    initialFreight(),
    freight,
    { ...initialFreight('丙'), progress: 12 },
    moveWagon(freight, 12),
  ]) {
    const active = { ...state, q05 }
    for (const text of ['しんこう', 'はちごう', 'にふだ', '荷札', '0713', '']) {
      assert.equal(advance(active, { type: 'answer', text }), active)
    }
    const done = resume(advance(active, { type: 'answer', text: '　ｲﾁｺﾞｳ ' }))
    assert.equal(done.results.Q05, 'solved')
    assert.equal(done.shown, 0)
    assert.deepEqual(done.q05, q05)
    assert.deepEqual(historyOf(done).threads.at(-1)?.at(-1), {
      type: 'narration',
      text: '無線試験機を積んだ木箱は、一号の鉄橋を渡って新港埠頭へ運ばれた。装置の運搬経路が明らかになった。',
    })
    let next = resume(reveal(done))
    assert.equal(next.shown, 1)
    assert.equal(advance(next, { type: 'arrive' }), next)
    while (!ready(next)) next = reveal(next)
    assert.deepEqual(current(next).action, { type: 'arrive', place: 'bridge' })
    const bridge = advance(next, { type: 'arrive' })
    assert.equal(historyOf(bridge).puzzles.at(-1)?.id, 'Q06')
    assert.equal(advance(bridge, { type: 'answer', text: 'みらい' }).currentEventId, 'signal')
  }
})

test('Q05 描画した枕木は12本。印は通過時だけ表示し、文字を強調しない', async (t) => {
  const server = await createServer({
    configFile: false,
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  })
  t.after(() => server.close())
  const { Question: View } = (await server.ssrLoadModule('/src/Cards.tsx')) as { Question: typeof Question }
  const active = resume(legacy)
  const p = historyOf(active).puzzles.at(-1)!
  const render = (q05: FreightDraft) =>
    renderToStaticMarkup(
      createElement(View, {
        p,
        state: { ...active, q05 },
        submit: () => false,
        getHint: () => {},
        showDoc: () => {},
      }),
    )
  const track = (html: string) => html.split('aria-label="線路">')[1].split('</svg>')[0]
  const letters = (html: string) =>
    Array.from(track(html).matchAll(/<text [^>]+>[ぁ-ん]<\/text>/g), (m) => m[0])
  const empty = render(initialFreight())
  assert.match(empty, /貨物引渡証.*貨物運搬の略図/s)
  assert.match(empty, /id="answer"/)
  assert.equal(letters(empty).length, 12)
  for (const progress of [0, 1, 8, 12]) {
    const html = render(moveWagon(freight, progress))
    assert.doesNotMatch(html, /仮問題|試作用に解答|いちごう|港一号|Y-0713/)
    assert.deepEqual(letters(html), letters(empty))
    const rows = track(html).split('role="img"').slice(1)
    assert.equal(rows.length, 12)
    for (const [i, row] of rows.entries()) {
      const { left, right } = printsAt(freight, i)
      assert.equal(row.includes('transform="scale(1 -1)"'), i < progress && right !== 'NONE')
      const count = i < progress ? [left, right].filter((mark) => mark !== 'NONE').length : 0
      assert.equal(row.match(/fill="currentColor"/g)?.length ?? 0, count)
    }
  }
})
