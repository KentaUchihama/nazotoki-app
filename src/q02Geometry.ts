import board from './q02_oblique_board_trial.json' with { type: 'json' }

export type Point = readonly [number, number]
export type Polygon = readonly Point[]
export type Phase = 'dock' | 'yacht'
export type Sticker = { turn: number; at: Point | null }
export type Placement = Sticker & { at: Point }
const point = ([x, y]: number[]): Point => [x, y]
export const paper = board.paper_outline.map(point)
export const outlines = { dock: board.dock_outline.map(point), yacht: board.yacht_outline.map(point) }
export const windowRadius = board.window_diameter / 2
export const fontSize = board.font_size
// Do not expose classification, piece IDs or reading order in the rendered lettering.
export const letters = board.letters
  .map(({ x, y, text }) => ({ x, y, text }))
  .sort((a, b) => a.y - b.y || a.x - b.x)
export const pieces = board.pieces.map(({ id, outline }) => {
  const window = board.windows.find((w) => w.piece_id === id)
  return {
    id,
    outline: outline[0].slice(0, -1).map(point),
    window: window && point(window.local_center),
  }
})

export function transform([x, y]: Point, { turn, at: [a, b] }: Placement): Point {
  switch (turn) {
    case 0:
      return [a + x, b + y]
    case 1:
      return [a - y, b + x]
    case 2:
      return [a - x, b - y]
    case 3:
      return [a + y, b - x]
    default:
      throw Error('Invalid turn')
  }
}
export function shape(index: number, pose: Placement) {
  return pieces[index].outline.map((p) => transform(p, pose))
}
export function center(poly: Polygon): Point {
  const xs = poly.map((p) => p[0]),
    ys = poly.map((p) => p[1])
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]
}
export function centered(index: number, turn: number, [x, y]: Point): Placement {
  const [u, v] = transform(center(pieces[index].outline), { turn, at: [0, 0] })
  return { turn, at: [x - u, y - v] }
}

const cross = ([x, y]: Point, [u, v]: Point, [a, b]: Point) => (u - x) * (b - y) - (v - y) * (a - x)
function edges(poly: Polygon) {
  return poly.map((p, i) => [p, poly[(i + 1) % poly.length]] as const)
}
export function area(poly: Polygon) {
  return edges(poly).reduce((sum, [p, q]) => sum + cross([0, 0], p, q), 0) / 2
}

// Clip ears once in local coordinates. This keeps the notches in concave stickers
// and lets the separating-axis test accept shared edges without accepting overlap.
function triangulate(poly: Polygon) {
  const ring = area(poly) > 0 ? [...poly] : [...poly].reverse()
  const parts: Polygon[] = []
  while (ring.length > 3) {
    const i = ring.findIndex((b, k) => {
      const a = ring.at(k - 1)!,
        c = ring[(k + 1) % ring.length]
      return (
        cross(a, b, c) > 0 &&
        !ring.some(
          (p) =>
            p !== a &&
            p !== b &&
            p !== c &&
            cross(a, b, p) >= 0 &&
            cross(b, c, p) >= 0 &&
            cross(c, a, p) >= 0,
        )
      )
    })
    if (i < 0) throw Error('Invalid sticker outline')
    parts.push([ring.at(i - 1)!, ring[i], ring[(i + 1) % ring.length]])
    ring.splice(i, 1)
  }
  return [...parts, ring]
}
const triangles = pieces.map((p) => triangulate(p.outline))
const partsAt = (index: number, pose: Placement) =>
  triangles[index].map((t) => t.map((p) => transform(p, pose)))
function separated(a: Polygon, b: Polygon) {
  return a.some((p, i) => b.every((q) => cross(p, a[(i + 1) % a.length], q) <= 0))
}
function overlap(a: Polygon, b: Polygon) {
  return !separated(a, b) && !separated(b, a)
}

const width = Math.max(...paper.map((p) => p[0])),
  height = Math.max(...paper.map((p) => p[1]))

// The mat includes the margins and the green spaces beside the paper's steps.
// Its limits stay fixed when a rotation temporarily expands the viewport.
export const mat = { left: -0.5, top: -0.5, right: width + 0.5, bottom: height + 0.55 }

function onMat(poly: Polygon) {
  return poly.every(([x, y]) => x >= mat.left && x <= mat.right && y >= mat.top && y <= mat.bottom)
}

// A finger can be inside the mat while the far end of the sticker is outside.
// Keep the free drag under the finger and constrain only the drop preview.
export function constrainToMat(index: number, pose: Placement): Placement {
  const outline = shape(index, pose)
  const xs = outline.map(([x]) => x)
  const ys = outline.map(([, y]) => y)
  const dx = Math.max(0, mat.left - Math.min(...xs)) + Math.min(0, mat.right - Math.max(...xs))
  const dy = Math.max(0, mat.top - Math.min(...ys)) + Math.min(0, mat.bottom - Math.max(...ys))
  return { turn: pose.turn, at: [pose.at[0] + dx, pose.at[1] + dy] }
}

// Only the reference layouts must stay inside the stepped paper without overlap.
const cutouts: Polygon[] = edges(paper).flatMap(([[x, y], [u, v]]) =>
  y === v && y > 0 && y < height
    ? [
        [
          [Math.min(x, u), y],
          [Math.max(x, u), y],
          [Math.max(x, u), height],
          [Math.min(x, u), height],
        ] as Polygon,
      ]
    : [],
)
function fits(parts: Polygon[], obstacles: Polygon[]) {
  return parts.every(
    (t) =>
      t.every(([x, y]) => x >= 0 && x <= width && y >= 0 && y <= height) &&
      !cutouts.some((c) => overlap(t, c)) &&
      !obstacles.some((other) => overlap(t, other)),
  )
}

export const placed = (s: Sticker): s is Placement => s.at !== null
export function validStickers(stickers: Sticker[], mode: 'layout' | 'draft' = 'layout') {
  if (!Array.isArray(stickers) || stickers.length !== pieces.length) return false
  const obstacles: Polygon[] = []
  for (const [index, s] of stickers.entries()) {
    if (!s || !Number.isInteger(s.turn) || s.turn < 0 || s.turn > 3) return false
    if (!placed(s)) continue
    if (
      !Array.isArray(s.at) ||
      s.at.length !== 2 ||
      !s.at.every((n) => typeof n === 'number' && Number.isInteger(n * 4))
    )
      return false
    if (mode === 'draft') {
      // Rotation keeps the centre of the original drop, even at the mat's edge.
      const outline = shape(index, s)
      if (onMat(outline)) continue
      const pivot = center(outline)
      if (![0, 1, 2, 3].some((turn) => onMat(shape(index, centered(index, turn, pivot))))) return false
      continue
    }
    const parts = partsAt(index, s)
    if (!fits(parts, obstacles)) return false
    obstacles.push(...parts)
  }
  return true
}

// Length of collinear contact, independent of the identity or solution of a piece.
function contact([a, b]: readonly [Point, Point], [c, d]: readonly [Point, Point]) {
  if (cross(a, b, c) !== 0 || cross(a, b, d) !== 0) return 0
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    length = Math.hypot(dx, dy)
  const along = ([x, y]: Point) => ((x - a[0]) * dx + (y - a[1]) * dy) / length
  const u = along(c),
    v = along(d)
  return Math.max(0, Math.min(length, Math.max(u, v)) - Math.max(0, Math.min(u, v)))
}

// Keep quarter-cell placements possible, but favour the grid lines and
// midpoints. A flush edge attracts more strongly than the grid alone.
function dragCost(distance: number, [x, y]: Point, touching: number) {
  const gridDistance = Math.hypot(x - Math.round(x * 2) / 2, y - Math.round(y * 2) / 2)
  const edgePull = touching > 0 ? 0.18 + Math.min(touching, 4) * 0.04 : 0
  return distance + gridDistance * 0.8 - edgePull
}

export function snap(phase: Phase, stickers: Sticker[], index: number, free: Placement) {
  const boundaries = edges(outlines[phase])
  stickers.forEach((s, i) => {
    if (i === index || !placed(s)) return
    boundaries.push(...edges(shape(i, s)))
  })
  const radius = 0.75,
    step = 0.25
  const [x, y] = free.at
  let best: Placement | null = null,
    score = Infinity
  for (let u = Math.ceil((x - radius) / step) * step; u <= x + radius; u += step) {
    for (let v = Math.ceil((y - radius) / step) * step; v <= y + radius; v += step) {
      const distance = Math.hypot(u - x, v - y)
      if (distance > radius) continue
      const pose: Placement = { turn: free.turn, at: [u, v] }
      const outline = shape(index, pose)
      if (!onMat(outline)) continue
      const touching = edges(outline).reduce(
        (sum, edge) => sum + boundaries.reduce((total, line) => total + contact(edge, line), 0),
        0,
      )
      const cost = dragCost(distance, pose.at, touching)
      if (cost < score) {
        best = pose
        score = cost
      }
    }
  }
  return best
}

// Only geometry tests compare the supplied solutions. Dock placements
// are local to the dock, while both displayed outlines are already global.
export function matchesLayout(phase: Phase, stickers: Sticker[]) {
  return (
    stickers.length === pieces.length &&
    board.pieces.every((p, i) => {
      const { rotation_deg, translation } = p[phase]
      const offset = phase === 'dock' ? board.dock_offset : [0, 0]
      const s = stickers[i]
      return (
        s.turn * 90 === rotation_deg &&
        s.at !== null &&
        s.at[0] === translation[0] + offset[0] &&
        s.at[1] === translation[1] + offset[1]
      )
    })
  )
}
