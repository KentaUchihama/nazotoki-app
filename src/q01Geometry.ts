import data from './q01_verified_geometry.json' with { type: 'json' }

export type Point = readonly [number, number]
export type Track = readonly Point[]
const point = ([x, y]: number[]): Point => [x, y]
export const { rowHeight, offsetRange } = data
export const [minOffset, maxOffset] = offsetRange
export const centers = data.letterCenters.map(point)
export const cellPitch = centers[1][0] - centers[0][0]
// Saves and controls use whole cells. Convert to SVG units only at geometry boundaries.
export const shiftX = (cells: number) => cells * cellPitch

// Logical sizes shared with the clearance checks. All three lines use the same gauge.
export const sleeperWidth = 0.96
export const bridgeLength = 2.5
export const bridgeWidth = 2
export const cellSize = 3.7
export const fixedLength = 2
export const boardHeight = data.paths.length * rowHeight
const railXs = data.paths.flat(2).map(([x]) => x)
export const boardLeft = Math.min(...railXs) + shiftX(minOffset) - 1
export const boardWidth = Math.max(...railXs) + shiftX(maxOffset) + 1 - boardLeft

// Quantize every pointer sample, using the actual width of the current board.
export function dragSteps(deltaPx: number, widthPx: number) {
  const stepPx = (widthPx * cellPitch) / boardWidth
  return Math.sign(deltaPx) * Math.round(Math.abs(deltaPx) / stepPx)
}

export const top = data.ports[0]
export const bottom = data.ports.at(-1)!
// Marks are indexed by the fixed ports at each edge, never by a moving panel.
export const topMarks = ['△', '○', '□'] as const
export const bottomMarks = ['○', '□', '△'] as const
export const postmarkRoute = ['△', '○'] as const
export const fixedTracks: Track[] = [
  ...top.map((x): Track => [
    [x, -fixedLength],
    [x, 0],
  ]),
  ...bottom.map((x): Track => [
    [x, boardHeight],
    [x, boardHeight + fixedLength],
  ]),
]

// Game and save IDs always follow the numbered clues, independently of the JSON row order.
export const panels = [
  { row: 1, clue: '鉄道の建設が始まった元号' },
  { row: 4, clue: '鉄道資材を船から降ろすことを表した言葉' },
  { row: 2, clue: '横浜と最初に鉄道で結ばれた場所' },
  { row: 0, clue: '鉄道資材が陸揚げされた港の名前' },
  { row: 3, clue: 'この地に建設された初代の駅の名前（「初代」を除く）' },
].map(({ row, clue }) => {
  const reading = data.words[row]
  const tracks = data.paths[row].map((path) => path.map(point))
  return {
    row,
    clue,
    reading,
    tracks,
    centers: centers.slice(0, reading.length),
    bridges: data.crossings[row].map(point),
    top: tracks.map((path) => path[0][0]).sort((a, b) => a - b),
    bottom: tracks.map((path) => path.at(-1)![0]).sort((a, b) => a - b),
  }
})

export type Layout = { order: number[]; offsets: number[] }
const ids = panels.map((_, i) => i)
export function validLayout({ order, offsets }: Layout) {
  return (
    Array.isArray(order) &&
    order.length === ids.length &&
    ids.every((id) => order.includes(id)) &&
    Array.isArray(offsets) &&
    offsets.length === ids.length &&
    offsets.every((x) => Number.isInteger(x) && x >= minOffset && x <= maxOffset)
  )
}

// Test every seam by its actual endpoints. No letters or solution data participate.
export function connected(layout: Layout) {
  if (!validLayout(layout)) return false
  let ends = top
  for (const id of layout.order) {
    const panel = panels[id]
    const x = shiftX(layout.offsets[id])
    if (!panel.top.every((port, i) => port + x === ends[i])) return false
    ends = panel.bottom.map((port) => port + x)
  }
  return bottom.every((port, i) => port === ends[i])
}
