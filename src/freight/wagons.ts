export const sleepers = ['し', 'ん', 'い', 'は', 'ち', 'れ', 'こ', 'う', 'ご', 'ご', 'う', 'み'] as const
export const wagonIds = ['甲', '乙', '丙'] as const
export type Wagon = (typeof wagonIds)[number]
export type Side = 'left' | 'right'
export type Shape = 'CIRCLE' | 'SQUARE' | 'DIAMOND'
export type Mark = Shape | 'NONE'
type Wheel = readonly [Mark, Mark, Mark, Mark, Mark, Mark]
export const recordedAt = [1, 8, 12] as const
type Traces = Record<(typeof recordedAt)[number], [Shape] | [Shape, Shape]>
type WagonData = Record<Side, Wheel> & { cargo: string; traces: Traces }

// Each rubbing records a multiset, not a left/right pair. A single print means the other side was blank.
export const wagons: Record<Wagon, WagonData> = {
  甲: {
    cargo: 'Y-0321',
    left: ['NONE', 'DIAMOND', 'CIRCLE', 'SQUARE', 'CIRCLE', 'SQUARE'],
    right: ['DIAMOND', 'SQUARE', 'CIRCLE', 'CIRCLE', 'DIAMOND', 'NONE'],
    traces: { 1: ['SQUARE', 'SQUARE'], 8: ['CIRCLE', 'CIRCLE'], 12: ['DIAMOND', 'CIRCLE'] },
  },
  乙: {
    cargo: 'Y-0713',
    left: ['SQUARE', 'DIAMOND', 'CIRCLE', 'NONE', 'DIAMOND', 'CIRCLE'],
    right: ['SQUARE', 'DIAMOND', 'DIAMOND', 'CIRCLE', 'DIAMOND', 'NONE'],
    traces: { 1: ['CIRCLE', 'DIAMOND'], 8: ['DIAMOND'], 12: ['CIRCLE'] },
  },
  丙: {
    cargo: 'Y-0812',
    left: ['SQUARE', 'NONE', 'CIRCLE', 'CIRCLE', 'DIAMOND', 'DIAMOND'],
    right: ['NONE', 'SQUARE', 'DIAMOND', 'CIRCLE', 'DIAMOND', 'CIRCLE'],
    traces: { 1: ['CIRCLE'], 8: ['SQUARE'], 12: ['DIAMOND', 'CIRCLE'] },
  },
}

export type FreightDraft = {
  version: 1
  wagon: Wagon
  a: number
  b: number
  progress: number
  keyword: string
}

export function initialFreight(wagon: Wagon = '甲', keyword = ''): FreightDraft {
  return { version: 1, wagon, a: 0, b: 0, progress: 0, keyword }
}

export function restoreFreight(draft?: FreightDraft): FreightDraft {
  if (!draft || draft.version !== 1) return initialFreight()
  const { wagon, a, b, progress, keyword } = draft
  const input = typeof keyword === 'string' && keyword.length <= 32 ? keyword : ''
  if (
    !wagonIds.includes(wagon) ||
    ![a, b].every((v) => Number.isInteger(v) && v >= 0 && v < 6) ||
    !Number.isInteger(progress) ||
    progress < 0 ||
    progress > sleepers.length
  )
    return initialFreight('甲', input)
  return { version: 1, wagon, a, b, progress, keyword: input }
}

export function mod6(x: number) {
  return ((x % 6) + 6) % 6
}

// At progress i the next contact stamps sleeper i + 1. Both wheels face the viewer from outside.
export function contacts({ a, b }: FreightDraft, progress: number) {
  return { left: mod6(a - progress), right: mod6(b + progress) }
}

export function printsAt(draft: FreightDraft, index: number) {
  const wheels = wagons[draft.wagon]
  const { left, right } = contacts(draft, index)
  return { left: wheels.left[left], right: wheels.right[right] }
}

// Indices increase clockwise from the bottom, so turning clockwise brings a smaller index down.
export function turnWheel(draft: FreightDraft, side: Side, clockwiseSteps: number): FreightDraft {
  const key = side === 'left' ? 'a' : 'b'
  return { ...draft, [key]: mod6(draft[key] - clockwiseSteps), progress: 0 }
}

export function moveWagon(draft: FreightDraft, position: number): FreightDraft {
  const progress = Math.max(0, Math.min(sleepers.length, Math.round(position)))
  return { ...draft, progress }
}
