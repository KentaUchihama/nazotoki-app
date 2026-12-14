import assert from 'node:assert/strict'
import test from 'node:test'
import { advance, current, historyOf, restore, reveal, start, type State } from '../src/game.ts'
import {
  connected,
  fixedTracks,
  initialRailway,
  letterCells,
  panelReading,
  panels,
  trackPath,
  type Point,
  type RailwayDraft,
} from '../src/q01.ts'

const kana = ['めいじ', 'りくあげ', 'しながわ', 'よこはまこう', 'よこはまえき']
const katakana = ['メイジ', 'リクアゲ', 'シナガワ', 'ヨコハマコウ', 'ヨコハマエキ']
const kanji = ['明治', '陸揚げ', '品川', '横浜港', '横浜駅']

const configurations = panels.reduce<number[][]>(
  (cases) => cases.flatMap((previous) => [-1, 0, 1].map((offset) => [...previous, offset])),
  [[]],
)

// Independently trace the visible strokes on the integer grid, without a word list.
// Exposed ends, branches, disconnected loops and unused pieces all invalidate a route.
function trace(offsets: number[]) {
  const tracks: Point[][] = [
    ...fixedTracks.map((track) => [...track]),
    ...panels.flatMap(({ tracks, y }, i) =>
      tracks.map((track) => track.map(([x, dy]): Point => [x + offsets[i], y + dy])),
    ),
  ]
  const graph = new Map<string, Point[]>()
  function add(a: Point, b: Point) {
    const edges = graph.get(String(a)) ?? []
    edges.push(b)
    graph.set(String(a), edges)
  }
  for (const track of tracks) {
    let prev = track[0]
    for (const end of track.slice(1)) {
      const [dx, dy] = [end[0] - prev[0], end[1] - prev[1]]
      assert.ok((dx === 0) !== (dy === 0))
      for (let step = 0; step < Math.abs(dx) + Math.abs(dy); step++) {
        const next: Point = [prev[0] + Math.sign(dx), prev[1] + Math.sign(dy)]
        add(prev, next)
        add(next, prev)
        prev = next
      }
    }
  }
  const start = fixedTracks[0][0],
    end = fixedTracks[1][0]
  for (const [point, neighbors] of graph) {
    if (neighbors.length !== (point === String(start) || point === String(end) ? 1 : 2)) return null
  }
  const path: Point[] = [start]
  while (path.length < graph.size) {
    const next = graph.get(String(path.at(-1)))!.find((p) => String(p) !== String(path.at(-2)))
    if (!next) return null
    path.push(next)
  }
  return String(path.at(-1)) === String(end) ? path : null
}

test('Q01 全243配置で描画線をたどり、文字を使わない境界判定と一致する唯一の経路を検証', () => {
  assert.equal(new Set(configurations.map(String)).size, 243)
  const solutions = configurations.filter((offsets) => {
    const path = trace(offsets)
    assert.equal(connected(offsets), !!path, String(offsets))
    return !!path
  })
  assert.deepEqual(solutions, [[0, 0, 0, 0, 0]])
  const route = trace(solutions[0])!
  const corners = route.filter((p, i) => {
    if (i === 0 || i === route.length - 1) return true
    const a = route[i - 1],
      b = route[i + 1]
    return a[0] !== b[0] && a[1] !== b[1]
  })
  assert.equal(trackPath(corners), 'M1 -1 V7 H3 V1 H5 V9 H7 V3 H9 V-1')
  const cells = panels.flatMap((panel, row) =>
    letterCells(panel, kanji[row]).map(({ x, y, letter }) => ({
      x: x + solutions[0][row],
      y: y + panel.y,
      row,
      letter,
    })),
  )
  assert.equal(cells.length, 23)
  const hits = route.flatMap(([x, y]) => cells.filter((cell) => cell.x === x && cell.y === y))
  assert.deepEqual(
    hits.map(({ x, y }) => [x, y]),
    [
      [2, 7],
      [4, 1],
      [6, 9],
      [8, 3],
    ],
  )
  assert.ok(!hits.some((cell) => cell.row === 2))
  assert.equal(hits.map((cell) => cell.letter).join(''), 'はじまり')
  assert.equal(
    hits
      .reverse()
      .map((cell) => cell.letter)
      .join(''),
    'りまじは',
  )
})

const station: State = { ...start(), currentEventId: 'station', shown: 1 }
const complete: RailwayDraft = {
  entries: kanji,
  offsets: configurations.find(connected)!,
  keyword: 'はじまり',
}
function answer(draft: RailwayDraft) {
  const state = { ...station, q01: draft }
  return advance(state, { type: 'answer', text: draft.keyword })
}
test('Q01 穴埋め5件・全線接続・最終語の三条件がすべて必要', () => {
  assert.equal(advance(station, { type: 'answer', text: 'はじまり' }), station)
  for (const offsets of configurations) {
    const state = answer({ ...complete, offsets })
    assert.equal(state.results.Q01 === 'solved', !!trace(offsets))
  }
  for (const i of panels.keys()) {
    for (const value of ['', 'あ', kana[i] + 'あ', '大正']) {
      const entries = [...kanji]
      entries[i] = value
      const draft = { ...complete, entries }
      assert.deepEqual(answer(draft), { ...station, q01: draft })
    }
  }
  for (const keyword of ['', 'りまじは', '始り', 'test01']) {
    assert.equal(answer({ ...complete, keyword }).currentEventId, 'station')
  }
})
test('Q01 表記の変換と正解時の既存ナレーション・通信再開', () => {
  for (const entries of [kana, katakana, kanji, ['明治', '陸揚', '品川', '横濱港', '横濱驛']]) {
    assert.deepEqual(entries.map(panelReading), kana)
    for (const keyword of ['はじまり', 'ハジマリ', '始まり']) {
      const solved = answer({ ...complete, entries, keyword })
      assert.equal(solved.results.Q01, 'solved')
      assert.equal(current(solved).id, 'connected')
      const thread = historyOf(solved).threads[0]
      assert.equal(thread.at(-2)?.type, 'result')
      assert.equal(thread.at(-1)?.type, 'narration')
      assert.deepEqual(historyOf(reveal(solved)).threads[0].at(-1), current(solved).messages[0])
    }
  }
  assert.equal(panelReading(' ﾖｺﾊﾏ 駅 '), 'よこはまえき')
  assert.equal(panelReading('タイショウ'), 'たいしょう')
  assert.equal(panelReading('新橋'), 'しんばし')
})
test('Q01 旧版、途中入力、初期化、破損した下書き、スキップを区別して復元', () => {
  const initial = initialRailway()
  assert.deepEqual(initial, { entries: ['', '', '', '', ''], offsets: [1, -1, 1, 0, -1], keyword: '' })
  const draft = {
    entries: ['明治', 'りく', '', 'ヨコハマ', ''],
    offsets: [0, 1, -1, 0, 1],
    keyword: 'はじ',
  }
  const save = (s: State) => restore(JSON.stringify(s))
  for (const s of [
    station,
    { ...station, q01: draft },
    { ...station, q01: initial },
    answer(complete),
  ]) {
    assert.deepEqual(save(s), s)
  }
  for (const invalid of [
    { offsets: [0, 0, 0, 0, 2] },
    { entries: ['明治'] },
    { keyword: 1 },
    { offsets: null },
  ]) {
    assert.deepEqual(restore(JSON.stringify({ ...station, q01: { ...draft, ...invalid } })), station)
  }
  const skipped = save(advance({ ...station, q01: draft }, { type: 'skip' }))
  assert.equal(skipped.results.Q01, 'skipped')
  assert.equal(skipped.shown, 1)
  assert.deepEqual(skipped.q01, draft)
})
