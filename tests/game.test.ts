import assert from 'node:assert/strict'
import test from 'node:test'
import {
  advance,
  current,
  deliveryFor,
  hint,
  historyOf,
  isCorrect,
  keyword,
  ready,
  restore,
  reveal,
  start,
  type State,
} from '../src/game.ts'
import { documents, places, type Doc } from '../src/materials.ts'
import { chapters, scenes } from '../src/story.ts'

function readScene(state: State) {
  while (!ready(state)) state = reveal(state)
  return state
}

function finish(s: State, skip = false) {
  const state = readScene(s)
  const a = current(state).action
  if (a.type === 'puzzle')
    return advance(state, skip ? { type: 'skip' } : { type: 'answer', text: keyword(a.question) })
  if (a.type === 'ending') return state
  return advance(state, a)
}
function until(id: string) {
  let state = start()
  for (let i = 0; i < scenes.length; i++) {
    if (state.currentEventId === id) return state
    state = finish(state)
  }
  throw Error(id)
}
test('stable scene IDs, one final action, full prototype sequence', () => {
  assert.equal(new Set(scenes.map((s) => s.id)).size, scenes.length)
  assert.equal(scenes.filter((s) => s.action.type === 'ending').length, 1)
  assert.equal(scenes.at(-1)?.action.type, 'ending')
  const questions = scenes.flatMap((s) => (s.action.type === 'puzzle' ? [s.action.question] : []))
  assert.equal(questions.length, 15)
  questions.forEach((p, i) => {
    const num = (i + 1).toString().padStart(2, '0')
    assert.equal(p.id, 'Q' + num)
    assert.equal(p.answer, i < 14 ? null : 'かわらぬおもい')
    assert.equal(p.prototypeAnswer, i < 14 ? 'test' + num : null)
    assert.ok(!isCorrect(p, ''))
  })
  assert.ok(isCorrect(questions[0], ' ＴＥＳＴ０１ '))
  assert.ok(isCorrect(questions[14], 'カワラヌオモイ'))
})
test('only shown materials and ready locations are available', () => {
  let state = start()
  assert.equal(advance(state, { type: 'read' }), state)
  assert.deepEqual(historyOf(state).docs, [])
  state = reveal(state)
  assert.deepEqual(historyOf(state).docs, [])
  state = reveal(state)
  assert.deepEqual(historyOf(state).docs, ['first'])
  assert.deepEqual(historyOf(state).locations, [])
  assert.equal(advance(state, { type: 'skip' }), state)
  const road = until('to-station')
  assert.deepEqual(historyOf(road).locations, [])
  assert.deepEqual(historyOf(readScene(road)).locations, ['station'])
  const q1 = until('station')
  assert.equal(advance(q1, { type: 'answer', text: 'test02' }), q1)
  assert.equal(advance(q1, { type: 'next' }), q1)
  assert.deepEqual(historyOf(q1).locations, ['station'])
  assert.deepEqual(
    historyOf(q1).puzzles.map((p) => p.id),
    ['Q01'],
  )
})
test('hint state, skips and answers are independent and durable', () => {
  const state = hint(hint(hint(until('station'))))
  assert.equal(state.hints.Q01, 2)
  const saved = restore(JSON.stringify(state))
  assert.deepEqual(saved, state)
  assert.equal(finish(saved, true).results.Q01, 'skipped')
  assert.equal(finish(saved).results.Q01, 'solved')
  assert.notDeepEqual(finish(saved), finish(saved, true))
})
for (const skip of [false, true])
  test(skip ? 'all skips through ending' : 'all keywords through ending', () => {
    let state = start()
    const seen: Doc[] = []
    let lastChapter = -1
    for (const scene of scenes) {
      assert.equal(scene.id, state.currentEventId)
      assert.ok(scene.chapter === lastChapter || scene.chapter === lastChapter + 1)
      lastChapter = scene.chapter
      for (const [i, line] of scene.messages.entries()) {
        if (i) state = reveal(state)
        if ('doc' in line) seen.push(line.doc)
        const saved = restore(JSON.stringify(state))
        assert.deepEqual(historyOf(saved), historyOf(state))
        assert.deepEqual(historyOf(state).docs, seen)
        state = saved
      }
      assert.ok(ready(state))
      if (scene.action.type === 'puzzle') {
        const { question } = scene.action
        assert.equal(historyOf(state).locations.at(-1), question.place)
        assert.equal(state.results[question.id], undefined)
        assert.equal(advance(state, { type: 'answer', text: 'wrong' }), state)
        assert.ok(!seen.includes('last'))
      }
      state = finish(state, skip)
    }
    assert.equal(current(state).action.type, 'ending')
    assert.equal(Object.keys(state.results).length, 15)
    assert.ok(Object.values(state.results).every((r) => r === (skip ? 'skipped' : 'solved')))
    assert.deepEqual(historyOf(state).locations, Object.keys(places))
    assert.deepEqual(seen, Object.keys(documents))
    assert.equal(advance(state, { type: 'skip' }), state)
  })
test('story gates, historical versions and archival letter', () => {
  const at = (id: string) => historyOf(readScene(until(id)))
  assert.equal(at('before').version, 'old')
  assert.equal(at('rewrite').version, 'changed')
  assert.deepEqual(at('rewrite').docs.slice(-2), ['old', 'changed'])
  assert.equal(at('free').puzzles.length, 9)
  assert.equal(current(until('free')).chapter, 3)
  assert.ok(!at('free').docs.includes('signed'))
  assert.equal(current(until('signature')).chapter, 4)
  assert.ok(at('signature').docs.includes('signed'))
  assert.equal(current(until('decision')).chapter, 5)
  assert.ok(!at('decision').docs.includes('restored'))
  assert.equal(at('goodbye').version, 'restored')
  assert.ok(!at('goodbye').docs.includes('last'))
  assert.equal(at('archive').docs.at(-1), 'last')
  assert.equal(at('end').puzzles.length, 15)
})
test('reject damaged, obsolete or inconsistent saves', () => {
  for (const raw of ['null', '{', '{}']) assert.throws(() => restore(raw))
  for (const patch of [
    { schemaVersion: 0 },
    { currentEventId: '???' },
    { shown: 0 },
    { shown: 4 },
    { results: { Q01: 'solved' } },
    { hints: { Q15: 1 } },
    { currentEventId: 'end' },
  ]) {
    assert.throws(() => restore(JSON.stringify({ ...start(), ...patch })))
  }
})

test('each delivery reveals exactly one line, with no later threads unlocked', () => {
  let state = start()
  for (const scene of scenes) {
    while (!ready(state)) {
      const before = historyOf(state).threads
      state = reveal(state)
      const after = historyOf(state).threads
      assert.equal(after.length, scene.chapter + 1)
      assert.deepEqual(after.slice(0, -1), before.slice(0, -1))
      assert.equal(after.at(-1)!.length, before.at(-1)!.length + 1)
    }
    const before = historyOf(state).threads
    state = finish(state)
    if (current(state).chapter > scene.chapter) {
      const { threads } = historyOf(state)
      assert.deepEqual(threads.at(-1), [
        { type: 'chapter', chapter: scene.chapter + 1 },
        current(state).messages[0],
      ])
      const previous = threads[scene.chapter]
      assert.deepEqual(previous.slice(0, before[scene.chapter].length), before[scene.chapter])
      assert.equal(scene.action.type, 'nextChapter')
    }
  }
  const { threads, docs, puzzles } = historyOf(restore(JSON.stringify(state)))
  assert.equal(threads.length, 7)
  assert.deepEqual(
    threads.map((t) => t.filter((line) => line.type === 'result').length),
    [1, 3, 3, 2, 2, 4, 0],
  )
  assert.equal(docs.length, 16)
  assert.equal(puzzles.length, 15)
})

test('序章から終章まで、各章末で「次の章へ」を押すまで次の章を解放しない', () => {
  const breaks = scenes.filter((scene) => scene.action.type === 'nextChapter')
  assert.deepEqual(
    breaks.map((s) => s.chapter),
    chapters.slice(0, -1).map((_, i) => i),
  )
  for (const scene of breaks) {
    const entering = until(scene.id)
    if (!ready(entering)) assert.equal(advance(entering, { type: 'nextChapter' }), entering)
    const waiting = restore(JSON.stringify(readScene(entering)))
    assert.equal(deliveryFor(waiting).type, 'action')
    assert.equal(historyOf(waiting).threads.length, scene.chapter + 1)
    assert.equal(advance(waiting, { type: 'next' }), waiting)
    assert.equal(advance(waiting, { type: 'reply' }), waiting)
    assert.deepEqual(reveal(waiting), waiting)
    const next = advance(waiting, { type: 'nextChapter' })
    assert.equal(current(next).chapter, scene.chapter + 1)
    assert.equal(next.shown, 1)
    assert.equal(advance(next, { type: 'nextChapter' }), next)
  }
  const end = until('end')
  assert.equal(advance(end, { type: 'nextChapter' }), end)
})

test('章末の返信を一度だけ記録し、再開しても送信した章に留まる', () => {
  for (const id of ['request', 'doubt', 'resolve']) {
    const before = readScene(until(id))
    const { action, chapter } = current(before)
    assert.ok(action.type === 'reply')
    assert.equal(advance(before, { type: 'nextChapter' }), before)
    const sent = restore(JSON.stringify(advance(before, action)))
    assert.equal(current(sent).chapter, chapter)
    assert.equal(current(sent).action.type, 'nextChapter')
    assert.equal(sent.shown, 0)
    assert.throws(() => restore(JSON.stringify({ ...sent, shown: 1 })))
    const expected = [
      ...historyOf(before).threads[chapter],
      { type: 'message', speaker: 'me', text: action.text },
    ]
    assert.deepEqual(historyOf(sent).threads[chapter], expected)
    const next = advance(sent, { type: 'nextChapter' })
    assert.deepEqual(historyOf(next).threads[chapter], expected)
  }
})

test('short messages advance automatically, long or important lines wait for one tap', () => {
  const contact = until('connected')
  assert.equal(deliveryFor(contact).type, 'auto')
  assert.equal(deliveryFor(reveal(contact)).type, 'auto')
  assert.equal(deliveryFor(readScene(contact)).type, 'action')

  const long = until('memory')
  assert.equal(deliveryFor(long).type, 'tap')
  const shortImportant = reveal(long)
  assert.equal(shortImportant.shown, 2)
  assert.equal(deliveryFor(restore(JSON.stringify(shortImportant))).type, 'tap')
  const after = reveal(shortImportant)
  assert.equal(after.shown, 3)
  assert.equal(deliveryFor(after).type, 'auto')
})

test('give the next important line a beat and let scene actions take precedence', () => {
  const ordinary = deliveryFor(until('rail'))
  const dramatic = deliveryFor(until('signal'))
  assert.ok(ordinary.type === 'auto' && dramatic.type === 'auto' && dramatic.delay > ordinary.delay)
  assert.equal(deliveryFor(reveal(until('signal'))).type, 'tap')
  assert.equal(deliveryFor(until('to-dock')).type, 'action')
  assert.equal(deliveryFor(until('end')).type, 'action')
})
