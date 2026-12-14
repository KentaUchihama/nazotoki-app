import assert from 'node:assert/strict'
import test from 'node:test'
import data from '../src/q01_verified_geometry.json' with { type: 'json' }
import {
  bottom,
  bottomMarks,
  top,
  topMarks,
  postmarkRoute,
  connected,
  fixedTracks,
  fixedLength,
  boardLeft,
  boardWidth,
  boardHeight,
  cellPitch,
  shiftX,
  dragSteps,
  centers,
  panels,
  rowHeight,
  minOffset,
  maxOffset,
  bridgeLength,
  bridgeWidth,
  sleeperWidth,
  cellSize,
  type Point,
  type Layout,
  type Track,
} from '../src/q01Geometry.ts'

const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1])
const ids = panels.map((_, i) => i)

function search() {
  let candidates = 0
  const solutions: Layout[] = []
  const ways = [1]
  for (const i of ids) ways.push(ways[i] * (i + 1) * (maxOffset - minOffset + 1))
  const offsets = ids.map(() => 0)

  function visit(order: number[], remaining: number[], ends: number[]) {
    if (!remaining.length) {
      candidates++
      if (ends.every((x, i) => x === bottom[i])) solutions.push({ order, offsets: [...offsets] })
      return
    }
    for (const id of remaining) {
      const paths = panels[id].tracks
      for (let cells = minOffset; cells <= maxOffset; cells++) {
        const dx = cells * cellPitch
        // Every suffix of an open seam fails, including all its offset combinations.
        if (!ends.every((x) => paths.some((path) => path[0][0] + dx === x))) {
          candidates += ways[remaining.length - 1]
          continue
        }
        offsets[id] = cells
        visit(
          [...order, id],
          remaining.filter((i) => i !== id),
          paths.map((path) => path.at(-1)![0] + dx).sort((a, b) => a - b),
        )
      }
    }
  }
  visit([], ids, top)
  return { candidates, solutions }
}

const { candidates, solutions } = search()
test('Q01 上下の固定線と全段の接続口だけで全7,085,880通りを探索', () => {
  assert.equal(candidates, 7085880)
  assert.equal(solutions.length, 1)
  const solution = solutions[0]
  assert.ok(connected(solution))
  assert.deepEqual(
    solution.order.map((i) => panels[i].reading),
    ['よこはまこう', 'めいじ', 'しながわ', 'よこはまえき', 'りくあげ'],
  )
  assert.deepEqual(solution.offsets, [0, 0, 0, 0, 0])
  assert.deepEqual([[solution.order.map((i) => panels[i].row), solution.offsets]], data.solution)
  assert.deepEqual(
    fixedTracks.slice(0, 3).map((t) => t.at(-1)),
    top.map((x) => [x, 0]),
  )
  assert.deepEqual(
    fixedTracks.slice(3).map((t) => t[0]),
    bottom.map((x) => [x, boardHeight]),
  )
  for (const [a, b] of fixedTracks) assert.equal(distance(a, b), fixedLength)
  for (const id of ids)
    for (let dx = minOffset; dx <= maxOffset; dx++) {
      const offsets = [...solution.offsets]
      offsets[id] = dx
      assert.equal(connected({ ...solution, offsets }), dx === 0)
    }
})

test('Q01 1段階は文字の中心間隔。全9位置で線路とマスは枠内', () => {
  assert.deepEqual([minOffset, maxOffset], [-4, 4])
  for (const { tracks, centers } of panels) {
    for (const [i, [x, y]] of centers.entries()) {
      assert.equal(y, rowHeight / 2)
      if (i) assert.equal(x - centers[i - 1][0], cellPitch)
    }
    for (let offset = minOffset; offset <= maxOffset; offset++) {
      const dx = shiftX(offset)
      assert.equal(dx, offset * (centers[1][0] - centers[0][0]))
      for (const [x] of tracks.flat()) {
        assert.ok(
          x + dx - sleeperWidth / 2 > boardLeft && x + dx + sleeperWidth / 2 < boardLeft + boardWidth,
        )
      }
      for (const [x] of centers) {
        assert.ok(x + dx - cellSize / 2 > boardLeft && x + dx + cellSize / 2 < boardLeft + boardWidth)
      }
    }
  }
})

test('Q01 指を離す前から、表示倍率に応じて左右対称にマス単位で動く', () => {
  for (const width of [262.8125, 313, 325.625, 359.21875, 387]) {
    const pitch = (width * (centers[1][0] - centers[0][0])) / boardWidth
    for (const sign of [-1, 1]) {
      for (let i = 0; i <= maxOffset - minOffset; i++) {
        for (const fraction of [-0.49, 0, 0.49]) {
          const steps = dragSteps(sign * (i + fraction) * pitch, width)
          assert.ok(Number.isInteger(steps) && steps === sign * i)
        }
      }
    }
  }
})

function segments(track: Track) {
  return track.slice(1).map(([x, y], i) => {
    const [a, b] = track[i]
    assert.notEqual(a === x, b === y, 'zero-length or diagonal')
    return {
      a: track[i],
      b: track[i + 1],
      left: Math.min(a, x),
      right: Math.max(a, x),
      top: Math.min(b, y),
      bottom: Math.max(b, y),
    }
  })
}
type Segment = ReturnType<typeof segments>[number]
const gap = (s: Segment, t: Segment) =>
  Math.max(0, s.left - t.right, t.left - s.right, s.top - t.bottom, t.top - s.bottom)
const pointBox = ([x, y]: Point) => ({
  a: [x, y] as Point,
  b: [x, y] as Point,
  left: x,
  right: x,
  top: y,
  bottom: y,
})

test('Q01 自己交差・重複・端点接触を禁止し、全交差と橋・枕木・文字マスの余白を照合', () => {
  assert.equal(centers.length, 6)
  assert.ok(panels.reduce((sum, p) => sum + p.bridges.length, 0) < 36)
  for (const { row, tracks, bridges, centers, reading } of panels) {
    assert.equal(tracks.length, 3)
    assert.equal(centers.length, reading.length)
    for (const [side, y] of [
      [0, 0],
      [1, rowHeight],
    ]) {
      const ports: number[] = data.ports[row + side]
      assert.equal(new Set(ports).size, 3)
      assert.deepEqual(
        tracks.map((t) => t.at(side ? -1 : 0)),
        ports.map((x) => [x, y]),
      )
    }
    for (const t of tracks) assert.ok(t.slice(1, -1).every(([, y]) => y > 0 && y < rowHeight))
    const lines = tracks.flatMap((t, k) => segments(t).map((s, i) => ({ ...s, i, k })))
    const crossings: number[][] = []
    for (const [index, s] of lines.entries()) {
      for (const c of centers) {
        const d = gap(s, pointBox(c))
        assert.ok(d === 0 || d > (cellSize + sleeperWidth) / 2, 'unintended letter cell')
      }
      for (const t of lines.slice(index + 1)) {
        if (s.k === t.k && t.i === s.i + 1) {
          assert.deepEqual(s.b, t.a)
          assert.ok(gap(s, pointBox(t.b)) && gap(t, pointBox(s.a)), 'backtracking')
          continue
        }
        const d = gap(s, t)
        if (d > 0) {
          assert.ok(d >= 2 && d > sleeperWidth)
          continue
        }
        assert.notEqual(s.k, t.k, 'self-contact')
        assert.notEqual(s.left === s.right, t.left === t.right, 'shared interval')
        const c: Point = [Math.max(s.left, t.left), Math.max(s.top, t.top)]
        crossings.push([...c, s.k, t.k])
        const clearance = (bridgeLength + sleeperWidth) / 2
        assert.ok(
          [s.a, s.b, t.a, t.b].every((p) => distance(c, p) > clearance),
          'bridge at bend or endpoint',
        )
        assert.ok(
          lines.every((l) => l === s || l === t || gap(l, pointBox(c)) > clearance),
          'bridge over neighboring rail',
        )
      }
    }
    assert.deepEqual(crossings.sort(), [...data.crossings[row]].sort())
    for (const [i, [x, y]] of bridges.entries()) {
      for (const [u, v] of bridges.slice(i + 1))
        assert.ok(Math.abs(x - u) > bridgeLength || Math.abs(y - v) > bridgeWidth, 'overlapping decks')
      for (const [u, v] of centers)
        assert.ok(
          Math.abs(x - u) > (bridgeLength + cellSize) / 2 ||
            Math.abs(y - v) > (bridgeWidth + cellSize) / 2,
          'deck in cell',
        )
    }
  }
})

test('Q01 各印から実際の接続口をたどり、消印に対応する経路と通過文字を検証', () => {
  const { order, offsets } = solutions[0]
  const used = new Set<Track>()
  const paths = top.map((start, index) => {
    let x = start,
      length = 0
    const letters = new Map<number, string>()
    const rows: number[] = []
    for (const id of order) {
      const { tracks, reading, centers } = panels[id]
      const dx = shiftX(offsets[id])
      const matching = tracks.filter((t) => t[0][0] + dx === x)
      assert.equal(matching.length, 1)
      const track = matching[0]
      assert.ok(!used.has(track))
      used.add(track)
      const before = letters.size
      for (const s of segments(track)) {
        for (const [i, c] of centers.entries()) {
          // A vertex on a center belongs to both adjacent segments at the same distance.
          if (!gap(s, pointBox(c))) letters.set(length + distance(s.a, c), reading[i])
        }
        length += distance(s.a, s.b)
      }
      rows.push(letters.size - before)
      x = track.at(-1)![0] + dx
    }
    const end = bottom.indexOf(x)
    assert.notEqual(end, -1)
    const word = [...letters]
      .sort(([a], [b]) => a - b)
      .map(([, letter]) => letter)
      .join('')
    return { from: topMarks[index], to: bottomMarks[end], length, word, rows }
  })
  assert.equal(used.size, 15)
  assert.deepEqual(
    paths.map((p) => p.length),
    data.lengths,
  )
  assert.deepEqual(
    paths.map(({ from, to, word }) => [from, to, word]),
    [
      ['△', '○', 'はじまり'],
      ['○', '□', 'こうえき'],
      ['□', '△', 'いわ'],
    ],
  )
  const matches = paths.filter(({ from, to }) => from === postmarkRoute[0] && to === postmarkRoute[1])
  assert.equal(matches.length, 1)
  assert.equal(matches[0].word, 'はじまり')
  assert.deepEqual(matches[0].rows, [1, 1, 0, 1, 1])
})
