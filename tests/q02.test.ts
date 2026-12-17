import test from 'node:test'
import assert from 'node:assert/strict'
import { advance, current, historyOf, restore, reveal, start, type State } from '../src/game.ts'
import {
  bringToFront,
  initialDock,
  peelAll,
  replaceSticker,
  resetDock,
  rotateSticker,
} from '../src/q02.ts'
import {
  area,
  center,
  centered,
  constrainToMat,
  letters,
  mat,
  matchesLayout,
  outlines,
  paper,
  pieces,
  shape,
  snap,
  transform,
  validStickers,
  windowRadius,
  type Point,
  type Polygon,
} from '../src/q02Geometry.ts'
import board from '../src/q02_oblique_board_trial.json' with { type: 'json' }
import verified from './q02_oblique_verified.json' with { type: 'json' }
import { finishedYacht, solution } from './dockFixture.ts'

const load = (s: unknown) => restore(JSON.stringify(s))
const dock: State = {
  ...start(),
  currentEventId: 'dock',
  shown: 5,
  results: { Q01: 'solved' },
  q02: initialDock(),
}
const assembled = { ...initialDock(), stickers: solution('dock') }
const submit = (s: State, text: string) => advance(s, { type: 'answer', text })

// Split each oriented edge into primitive quarter-grid segments. Opposite edges
// cancel even when the two stickers have different subdivisions of the seam.
function boundary(polys: Polygon[]) {
  const net = new Map<string, number>()
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)
  for (const poly of polys) {
    const pts = area(poly) > 0 ? poly : [...poly].reverse()
    pts.forEach(([x, y], i) => {
      const [u, v] = pts[(i + 1) % pts.length]
      const dx = (u - x) * 4,
        dy = (v - y) * 4
      assert.ok(Number.isInteger(dx) && Number.isInteger(dy))
      const steps = gcd(Math.abs(dx), Math.abs(dy))
      const key = (j: number) => [4 * x + (j * dx) / steps, 4 * y + (j * dy) / steps].join(',')
      for (let k = 0; k < steps; k++) {
        const a = key(k),
          b = key(k + 1)
        const edge = a < b ? a + '/' + b : b + '/' + a
        net.set(edge, (net.get(edge) ?? 0) + (a < b ? 1 : -1))
      }
    })
  }
  return new Map([...net].filter(([, v]) => v))
}
function inside([x, y]: Point, p: Polygon) {
  let odd = false
  for (const [i, [a, b]] of p.entries()) {
    const [u, v] = p[(i + 1) % p.length]
    if (b > y !== v > y && x < a + ((u - a) * (y - b)) / (v - b)) odd = !odd
  }
  return odd
}

test('Q02 添付2点の全10形状・台紙・43文字・6窓を照合', () => {
  assert.deepEqual(board.pieces, verified.pieces)
  assert.deepEqual(paper, verified.paper_outline)
  assert.equal(pieces.length, 10)
  assert.equal(new Set(pieces.map((p) => JSON.stringify(p.outline))).size, 10)
  assert.equal(letters.length, 43)
  assert.equal(board.letters.filter((l) => l.type === 'decoy').length, 31)
  assert.equal(pieces.filter((p) => p.window).length, 6)
  assert.equal(windowRadius, 0.45)
  for (const [i, p] of pieces.entries()) {
    assert.equal(Math.abs(area(p.outline)), verified.pieces[i].area)
    if (!p.window) continue
    const [x, y] = p.window
    assert.ok(inside(p.window, p.outline))
    for (const [k, [u, v]] of p.outline.entries()) {
      const [a, b] = p.outline[(k + 1) % p.outline.length]
      const dot = (x - u) * (a - u) + (y - v) * (b - v)
      const t = Math.max(0, Math.min(1, dot / ((a - u) ** 2 + (b - v) ** 2)))
      assert.ok(Math.hypot(x - u - t * (a - u), y - v - t * (b - v)) > windowRadius)
    }
    const pose = { turn: 1, at: [5, 2] as Point }
    assert.deepEqual(transform(p.window, pose), [5 - y, 2 + x])
    assert.ok(inside(transform(p.window, pose), shape(i, pose)))
  }
})
for (const phase of ['dock', 'yacht'] as const) {
  test('Q02 ' + phase + ' 全辺と面積で隙間・重なり・はみ出しを検証し窓から文字を抽出', () => {
    const poses = solution(phase)
    assert.equal(poses.length, 10)
    assert.ok(validStickers(poses))
    assert.ok(matchesLayout(phase, poses))
    assert.ok(!matchesLayout(phase === 'dock' ? 'yacht' : 'dock', poses))
    const polygons = poses.map((s, i) => shape(i, s))
    assert.equal(
      polygons.reduce((sum, p) => sum + Math.abs(area(p)), 0),
      40,
    )
    assert.equal(Math.abs(area(outlines[phase])), 40)
    assert.deepEqual(boundary(polygons), boundary([outlines[phase]]))
    const windows = pieces
      .flatMap((piece, i) => {
        if (!piece.window) return []
        const [x, y] = transform(piece.window, poses[i])
        const visible = letters.filter((l) => Math.hypot(l.x - x, l.y - y) < windowRadius)
        assert.equal(visible.length, 1)
        assert.deepEqual([visible[0].x, visible[0].y], [x, y])
        return [{ x, y, id: piece.id, text: visible[0].text }]
      })
      .sort((a, b) => a.x - b.x)
    assert.deepEqual(
      windows.map((w) => w.id),
      board[`${phase}_read_order`],
    )
    const word = windows.map((w) => w.text).join('')
    assert.equal(word, phase === 'dock' ? 'ふねをつくれ' : 'じっけんしつ')
    assert.equal(word, board.keywords[phase])
    const other = board.letters.filter((l) => l.type === (phase === 'dock' ? 'yacht' : 'dock'))
    assert.equal(other.length, 6)
    for (const l of other) {
      assert.ok(inside([l.x, l.y], outlines[phase]))
      assert.ok(windows.every((w) => Math.hypot(l.x - w.x, l.y - w.y) >= 1))
    }
    for (const [i, s] of poses.entries()) {
      const [x, y] = s.at
      assert.deepEqual(snap(phase, poses, i, { turn: s.turn, at: [x + 0.09, y - 0.06] }), s)
    }
  })
}
test('Q02 吸着は台紙の段差や余白にも届き、緑の作業面の端から0.75マスまで引き寄せる', () => {
  const { stickers } = initialDock()
  const drop = (at: Point) => snap('dock', stickers, 1, { turn: 0, at })
  assert.deepEqual(drop([1.26, 0.51]), { turn: 0, at: [1.25, 0.5] })
  assert.deepEqual(drop([-1.25, 0]), { turn: 0, at: [-0.5, 0] })
  assert.equal(drop([-1.26, 0]), null)
  assert.deepEqual(drop([0, 5])?.at, [0, 5])
  assert.equal(drop([13, 0]), null)
  // At equal distances, prefer the position flush with the top of the dock.
  assert.deepEqual(drop([1, 3.125]), { turn: 0, at: [1, 3] })
  stickers[1] = { turn: 0, at: [0, 0] }
  assert.deepEqual(snap('dock', stickers, 3, { turn: 0, at: [0, 0] })?.at, [0, 0])
  assert.ok(snap('dock', stickers, 3, { turn: 0, at: [3, 0] }))
  assert.ok(!validStickers(stickers.map((s, i) => (i === 4 ? { turn: 0, at: [0, 1] } : s))))
  assert.ok(!validStickers(stickers.map((s, i) => (i === 4 ? { turn: 0, at: [2.2, 1] } : s))))
  assert.ok(!validStickers(stickers.map((s, i) => (i === 4 ? { turn: 4, at: null } : s))))
  let draft = initialDock()
  draft = replaceSticker(draft, 1, centered(1, 0, [3.25, 2]))
  for (let j = 1; j <= 4; j++) {
    draft = rotateSticker(draft, 1)
    assert.equal(draft.stickers[1].turn, j % 4)
    assert.deepEqual(draft.stickers[1], centered(1, j % 4, [3.25, 2]))
  }
})
test('Q02 近い辺には吸着し、深く重ねた場合は押し戻さない', () => {
  const { stickers } = initialDock()
  stickers[9] = { turn: 0, at: [3, 0] }
  for (const phase of ['dock', 'yacht'] as const) {
    const drop = (x: number) => snap(phase, stickers, 1, { turn: 0, at: [x, 0] })
    assert.deepEqual(drop(7.32)?.at, [7, 0])
    assert.deepEqual(drop(6.8)?.at, [7, 0])
    assert.deepEqual(drop(6.47)?.at, [6.5, 0])
    assert.deepEqual(drop(7.48)?.at, [7.5, 0])
    assert.deepEqual(drop(4)?.at, [4, 0])
  }
})
test('Q02 両形態で緑の左右の隅に重ねて貼り、前後関係と回転・リセット位置を復元', () => {
  for (const at of [
    [-0.5, 5.5],
    [11, 5.5],
  ] as const) {
    let draft = initialDock()
    for (const phase of ['dock', 'yacht'] as const) {
      assert.equal(draft.phase, phase)
      for (const i of [3, 1]) {
        const pose = snap(phase, draft.stickers, i, { turn: 0, at })
        assert.ok(pose)
        assert.deepEqual(pose.at, at)
        draft = replaceSticker(draft, i, pose)
      }
      assert.deepEqual(draft.order.slice(-2), [3, 1])
      assert.ok(inside([at[0] + 1, at[1] + 1.25], shape(1, { turn: 0, at })))
      assert.ok(inside([at[0] + 1, at[1] + 1.25], shape(3, { turn: 0, at })))
      assert.ok(validStickers(draft.stickers, 'draft'))
      assert.deepEqual(load({ ...dock, q02: draft }).q02, draft)
      const rotated = rotateSticker(draft, 3)
      assert.deepEqual(load({ ...dock, q02: rotated }).q02, rotated)
      if (phase === 'dock') {
        draft = load(submit({ ...dock, q02: draft }, 'ふねをつくれ')).q02!
        assert.deepEqual(resetDock(peelAll(draft)), draft)
        draft = peelAll(draft)
      }
    }
  }
})
test('Q02 全シールをどの向きで端までドラッグしても作業面内に置ける', () => {
  const { stickers } = initialDock()
  for (const i of pieces.keys()) {
    for (const turn of [0, 1, 2, 3]) {
      for (const x of [mat.left, mat.right]) {
        for (const y of [mat.top, mat.bottom]) {
          const free = centered(i, turn, [x, y])
          const pose = snap('dock', stickers, i, constrainToMat(i, free))
          assert.ok(pose)
          assert.equal(pose.turn, turn)
          assert.ok(
            shape(i, pose).every(
              ([u, v]) => u >= mat.left && u <= mat.right && v >= mat.top && v <= mat.bottom,
            ),
          )
        }
      }
    }
  }
})
test('Q02 両形態の全シールで、指が0.2マスずれても狙った位置に吸着する', () => {
  for (const phase of ['dock', 'yacht'] as const) {
    const { stickers } = initialDock()
    for (const [i, pose] of solution(phase).entries()) {
      const [x, y] = pose.at
      for (let n = 0; n < 16; n++) {
        const angle = (n * Math.PI) / 8
        const at: Point = [x + 0.2 * Math.cos(angle), y + 0.2 * Math.sin(angle)]
        assert.deepEqual(snap(phase, stickers, i, { turn: pose.turn, at }), pose)
      }
      stickers[i] = pose
    }
  }
})
test('Q02 正解見本の検証では斜辺の接触と実際の重なりを区別する', () => {
  const { stickers } = initialDock()
  const dock = solution('dock')
  stickers[0] = dock[0]
  stickers[1] = dock[1]
  assert.ok(validStickers(stickers))
  stickers[1] = { turn: dock[1].turn, at: [dock[1].at[0] - 0.25, dock[1].at[1]] }
  assert.ok(!validStickers(stickers))
  assert.ok(validStickers(stickers, 'draft'))
})
test('Q02 ドック・ヨットの全10枚を中心固定で回せて、4回で元の位置と向きに戻る', () => {
  for (const original of [assembled, finishedYacht('')]) {
    for (const [index, sticker] of original.stickers.entries()) {
      assert.ok(sticker.at)
      const pivot = center(shape(index, { turn: sticker.turn, at: sticker.at }))
      let draft = original
      for (let n = 1; n <= 4; n++) {
        draft = rotateSticker(draft, index)
        assert.deepEqual(draft.stickers[index], centered(index, (sticker.turn + n) % 4, pivot))
        assert.equal(draft.order.at(-1), index)
        assert.deepEqual(load({ ...dock, q02: draft }).q02, draft)
      }
      assert.deepEqual(draft.stickers, original.stickers)
    }
  }
})
test('Q02 重なりとはみ出しが同時に起きても回転し、選択した順序と配置を復元する', () => {
  const first = replaceSticker(initialDock(), 4, { turn: 0, at: [2, 0] })
  const both = replaceSticker(first, 9, { turn: 0, at: [2, 2] })
  assert.ok(validStickers(both.stickers))
  const turned = rotateSticker(both, 4)
  const front = { turn: 1, at: [5, -1] as Point }
  assert.deepEqual(turned.stickers[4], front)
  assert.deepEqual(turned.order.slice(-2), [9, 4])
  assert.equal(turned.stickers[9], both.stickers[9])
  assert.ok(inside([4.75, 2.25], shape(4, front)))
  assert.ok(inside([4.75, 2.25], shape(9, { turn: 0, at: [2, 2] })))
  const resumed = load({ ...dock, q02: turned })
  assert.deepEqual(resumed.q02, turned)
  const yacht = load(submit(resumed, 'ふねをつくれ')).q02!
  assert.equal(yacht.phase, 'yacht')
  const raised = bringToFront(yacht, 9)
  assert.deepEqual(raised.order.slice(-2), [4, 9])
  assert.deepEqual(raised.stickers, turned.stickers)
  assert.deepEqual(resetDock(raised), yacht)
  assert.deepEqual(resetDock(peelAll(raised)), yacht)
  assert.deepEqual(load({ ...dock, q02: raised }).q02, raised)
  const cleared = submit({ ...dock, q02: raised }, '実験室')
  assert.equal(cleared.results.Q02, 'solved')
  assert.deepEqual(load(cleared).q02, raised)
})
test('Q02 重ね順のない旧記録や不正な順序でもシールと進行を保持する', () => {
  const yacht = finishedYacht('じっ')
  for (const order of [undefined, null, [], Array(10).fill(0), [...yacht.order, 10]]) {
    const old = { ...yacht, order, initialOrder: order }
    assert.deepEqual(load({ ...dock, q02: old }).q02, yacht)
  }
})
test('Q02 どちらの段階でもシールが未配置・途中・別の形でもキーワードだけで進める', () => {
  const partial = replaceSticker(initialDock(), 1, { turn: 0, at: [1.25, 0.5] })
  for (const q02 of [
    initialDock(),
    partial,
    assembled,
    { ...initialDock(), stickers: solution('yacht') },
  ]) {
    const first = { ...dock, q02 }
    for (const wrong of ['', 'じっけん', 'じっけんしつあ', 'ふね']) {
      assert.equal(submit(first, wrong), first)
    }
    for (const word of ['じっけんしつ', 'ジッケンシツ', '実験室']) {
      const direct = load(submit(first, word))
      assert.equal(direct.results.Q02, 'solved')
      assert.equal(direct.currentEventId, 'experiment')
      assert.equal(direct.shown, 0)
      assert.deepEqual(direct.q02, q02)
    }
    const second = load(submit(first, ' フネヲツクレ '))
    assert.equal(second.currentEventId, 'dock')
    assert.equal(second.q02?.phase, 'yacht')
    assert.equal(second.results.Q02, undefined)
    assert.deepEqual(second.q02!.stickers, q02.stickers)
    assert.deepEqual(resetDock(peelAll(second.q02!)), second.q02)
    for (const wrong of ['', 'ふねをつくれ', 'じっけん']) {
      assert.equal(submit(second, wrong), second)
    }
    const solved = load(submit(second, '実験室'))
    assert.equal(solved.results.Q02, 'solved')
    assert.equal(solved.currentEventId, 'experiment')
    assert.deepEqual(solved.q02, second.q02)
  }
})
test('Q02 形態の切り替えとリセットで配置を維持し、正式解答の表記を受け付ける', () => {
  const first = { ...dock, q02: assembled }
  const second = submit(first, 'フネヲツクレ')
  assert.equal(current(second).id, 'dock')
  assert.equal(second.q02!.phase, 'yacht')
  assert.equal(second.q02!.stickers, first.q02.stickers)
  assert.deepEqual(load(second), second)
  const cleared = peelAll(second.q02!)
  assert.ok(cleared.stickers.every((s) => s.at === null))
  assert.deepEqual(resetDock(cleared), second.q02)
  assert.deepEqual(resetDock(assembled), initialDock())
  const partial = { ...rotateSticker(cleared, 2), keyword: 'じっ' }
  assert.deepEqual(load({ ...second, q02: partial }).q02, partial)
  for (const word of ['じっけんしつ', 'ジッケンシツ', '実験室']) {
    const ready = { ...second, q02: finishedYacht(word) }
    assert.equal(submit(ready, 'ふねをつくれ'), ready)
    const result = submit(ready, word)
    assert.equal(result.results.Q02, 'solved')
    assert.equal(result.shown, 0)
    assert.deepEqual(load(result), result)
    assert.equal(current(result).id, 'experiment')
  }
})
test('Q02 旧版の既読位置・開放済み資料・ヒントを維持し、不正な下書きは進行を残して復元', () => {
  for (const [before, after] of [
    [1, 1],
    [2, 5],
  ]) {
    const state = load({ ...dock, shown: before, q02: undefined, hints: before === 2 ? { Q02: 2 } : {} })
    assert.equal(state.shown, after)
    assert.deepEqual(load(state), state)
    assert.deepEqual(state.q02, initialDock())
  }
  for (const [before, after] of [
    [0, 0],
    [1, 1],
    [2, 4],
    [3, 6],
  ]) {
    const state = load({
      ...dock,
      currentEventId: 'experiment',
      shown: before,
      q02: undefined,
      results: { Q01: 'skipped', Q02: 'solved' },
      hints: before === 3 ? { Q03: 2 } : {},
    })
    assert.equal(state.shown, after)
    assert.deepEqual(load(state), state)
    assert.equal(historyOf(state).docs.includes('notes'), before >= 2)
  }
  // Overlap is now allowed. A pivot that could never have been on the paper is not.
  for (const stickers of [null, [], [{}], solution('dock').map((s) => ({ ...s, at: [40, 40] }))]) {
    const state = load({ ...dock, q02: { ...assembled, stickers } })
    assert.deepEqual(state, dock)
  }
})
test('Q02 図面の取得からハリスの紹介・手帳・Q03の解放まで', () => {
  const before = historyOf(dock)
  assert.deepEqual(before.docs, ['first', 'paper', 'drawing'])
  assert.doesNotMatch(JSON.stringify(before.threads), /ハリス|編集長/)
  const solved = submit({ ...dock, q02: finishedYacht('実験室') }, '実験室')
  const first = reveal(solved)
  assert.doesNotMatch(JSON.stringify(historyOf(first).threads), /ハリス/)
  const next = reveal(first)
  assert.match(JSON.stringify(historyOf(next).threads), /エドワード・ハリスさん/)
  assert.ok(!historyOf(next).docs.includes('notes'))
  const notes = reveal(reveal(next))
  assert.equal(historyOf(notes).docs.at(-1), 'notes')
  const q3 = reveal(reveal(notes))
  assert.equal(historyOf(q3).puzzles.at(-1)?.id, 'Q03')
  assert.equal(current(submit(q3, '電波')).id, 'memory')
})
