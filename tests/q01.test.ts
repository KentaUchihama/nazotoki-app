import assert from 'node:assert/strict'
import test from 'node:test'
import { advance, current, historyOf, restore, reveal, start, type State } from '../src/game.ts'
import {
  initialRailway,
  letterCells,
  panelReading,
  movePanel,
  resetRailway,
  type RailwayDraft,
} from '../src/q01.ts'
import { panels, connected, validLayout } from '../src/q01Geometry.ts'

const kana = ['めいじ', 'りくあげ', 'しながわ', 'よこはまこう', 'よこはまえき']
const katakana = ['メイジ', 'リクアゲ', 'シナガワ', 'ヨコハマコウ', 'ヨコハマエキ']
const kanji = ['明治', '陸揚げ', '品川', '横浜港', '横浜駅']
const station: State = { ...start(), currentEventId: 'station', shown: 1 }
const complete: RailwayDraft = {
  ...initialRailway(),
  entries: kanji,
  keyword: 'はじまり',
  order: [3, 0, 2, 4, 1],
  offsets: [0, 0, 0, 0, 0],
}
const save = (state: unknown) => restore(JSON.stringify(state))
function answer(draft: RailwayDraft) {
  return advance({ ...station, q01: draft }, { type: 'answer', text: draft.keyword })
}

test('Q01 初期配置の距離とランダム性、初回到着時からの保存', () => {
  const layouts = new Set<string>()
  for (let i = 0; i < 300; i++) {
    const state = advance({ ...start(), currentEventId: 'to-station', shown: 2 }, { type: 'arrive' })
    const draft = state.q01!
    assert.equal(draft.version, 9)
    assert.ok(validLayout(draft))
    assert.ok(draft.order.filter((id, j) => id !== complete.order[j]).length >= 3)
    assert.ok(draft.offsets.filter((x) => x !== 0).length >= 4)
    assert.ok(!connected(draft))
    assert.deepEqual(draft.initial, { order: draft.order, offsets: draft.offsets })
    assert.deepEqual(save(state), state)
    layouts.add(JSON.stringify(draft.initial))
  }
  assert.ok(layouts.size > 1)
})
test('Q01 小問に追随する横位置、上下移動、スナップ、範囲とリセット', () => {
  const draft = { ...complete, offsets: [1, 2, 3, 0, 4] }
  const moved = movePanel(draft, 3, 4, -2.8)
  assert.deepEqual(moved.order, [0, 2, 4, 1, 3])
  assert.deepEqual(moved.offsets, [1, 2, 3, -3, 4])
  assert.deepEqual(movePanel(moved, 3, -1, 6).order, draft.order)
  assert.equal(movePanel(moved, 3, -1, 6).offsets[3], 4)
  assert.equal(movePanel(moved, 3, 2, -8).offsets[3], -4)
  const reset = resetRailway(moved)
  assert.deepEqual(reset, { ...draft, ...draft.initial, keyword: '' })
  assert.deepEqual(resetRailway(reset), reset)
  assert.deepEqual(save({ ...station, q01: reset }).q01, reset)
})

test('Q01 マスは空欄・途中入力・余分な文字でも同じ座標と個数', () => {
  for (const [i, p] of panels.entries()) {
    assert.equal(p.centers.length, kana[i].length)
    for (const text of ['', 'あ', 'あいうえおかきくけこ', '品川', 'a漢!?']) {
      const cells = letterCells(p, text)
      assert.deepEqual(
        cells.map(({ x, y }) => [x, y]),
        p.centers,
      )
      assert.ok(cells.every((c) => /^[ぁ-ゖー]?$/.test(c.letter)))
      if (text === '') assert.ok(cells.every((c) => !c.letter))
      if (text === 'あ') assert.equal(cells.map((c) => c.letter).join(''), 'あ')
    }
  }
})
test('Q01 穴埋め5件・全線接続・最終語の三条件がすべて必要', () => {
  assert.equal(advance(station, { type: 'answer', text: 'はじまり' }), station)
  for (const order of [
    [0, 1, 2, 3, 4],
    [3, 0, 2, 1, 4],
    [3, 0, 2, 4, 4],
  ])
    assert.equal(answer({ ...complete, order }).currentEventId, 'station')
  for (const i of panels.keys()) {
    assert.equal(answer(movePanel(complete, i, complete.order.indexOf(i), 1)).currentEventId, 'station')
    for (const value of ['', 'あ', kana[i] + 'あ', '大正']) {
      const entries = [...kanji]
      entries[i] = value
      const draft = { ...complete, entries }
      assert.deepEqual(answer(draft), { ...station, q01: draft })
    }
  }
  for (const keyword of ['', 'こうえき', 'いわ', 'りまじは', '始り', 'test01']) {
    assert.equal(answer({ ...complete, keyword }).currentEventId, 'station')
  }
})
test('Q01 表記の変換と正解時の既存ナレーション・通信再開', () => {
  for (const entries of [kana, katakana, kanji, ['明治', '陸揚', '品川', '横濱港', '横濱驛']]) {
    assert.deepEqual(entries.map(panelReading), kana)
    assert.deepEqual(
      panels.map((panel, i) =>
        letterCells(panel, entries[i])
          .map((c) => c.letter)
          .join(''),
      ),
      kana,
    )
    for (const keyword of ['はじまり', 'ハジマリ', '始まり']) {
      const solved = answer({ ...complete, entries, keyword })
      assert.equal(solved.results.Q01, 'solved')
      assert.equal(current(solved).id, 'connected')
      assert.deepEqual(save(solved), solved)
      const thread = historyOf(solved).threads[0]
      assert.equal(thread.at(-2)?.type, 'result')
      assert.deepEqual(thread.at(-1), {
        type: 'narration',
        text: 'すべての始まりは、この駅だった。百年以上の時を超えた調査が、ここから始まる。',
      })
      assert.deepEqual(historyOf(reveal(solved)).threads[0].at(-1), current(solved).messages[0])
    }
  }
  assert.equal(panelReading(' ﾖｺﾊﾏ 駅 '), 'よこはまえき')
  assert.equal(panelReading('タイショウ'), 'たいしょう')
  assert.equal(panelReading('新橋'), 'しんばし')
})
test('Q01 旧版、途中入力、破損した下書き、スキップを区別して復元', () => {
  const old = {
    entries: ['明治', 'りく', '', 'ヨコハマ', ''],
    offsets: [0, 1, -1, 0, 1],
    keyword: 'はじ',
  }
  const migrated = save({ ...station, q01: old, hints: { Q01: 2 } })
  assert.deepEqual(migrated.q01!.entries, old.entries)
  assert.equal(migrated.q01!.keyword, old.keyword)
  assert.equal(migrated.hints.Q01, 2)
  assert.ok(!connected(migrated.q01!))
  assert.equal(save(station).q01?.version, 9)
  const partial = { ...migrated, q01: movePanel(migrated.q01!, 1, 4, 2) }
  assert.deepEqual(save(partial), partial)
  for (const invalid of [
    { offsets: [0, 0, 0, 0, 5] },
    { offsets: [0, 0, 1.5, 0, 0] },
    { offsets: null },
    { order: [0, 0, 0, 0, 0] },
    { order: [] },
    { initial: null },
    { entries: ['明治'] },
    { keyword: 1 },
    { version: 8 },
  ]) {
    const saved = save({ ...station, q01: { ...complete, ...invalid } })
    assert.ok(!connected(saved.q01!))
    assert.deepEqual(save(saved), saved)
    assert.equal(saved.currentEventId, 'station')
  }
  const skipped = save(advance(partial, { type: 'skip' }))
  assert.equal(skipped.results.Q01, 'skipped')
  assert.equal(skipped.shown, 1)
  assert.deepEqual(skipped.q01, partial.q01)
})
