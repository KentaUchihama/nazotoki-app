import { normalizeAnswer } from './readings.ts'
import board from './q02_oblique_board_trial.json' with { type: 'json' }
import { center, centered, pieces, placed, shape, validStickers, type Sticker } from './q02Geometry.ts'

export type DockDraft = {
  version: 1
  stickers: Sticker[]
  order: number[]
  keyword: string
} & ({ phase: 'dock' } | { phase: 'yacht'; initial: Sticker[]; initialOrder: number[] })

// Sticker IDs stay fixed. Only the paint order changes, from back to front.
const defaultOrder = pieces.map((_, index) => index)
function restoreOrder(order?: number[]) {
  return Array.isArray(order) &&
    order.length === pieces.length &&
    defaultOrder.every((i) => order.includes(i))
    ? order
    : defaultOrder
}

export function initialDock(): DockDraft {
  return {
    version: 1,
    phase: 'dock',
    stickers: pieces.map(() => ({ turn: 0, at: null })),
    order: defaultOrder,
    keyword: '',
  }
}

export function resetDock(draft: DockDraft): DockDraft {
  return draft.phase === 'dock'
    ? initialDock()
    : { ...draft, stickers: draft.initial, order: draft.initialOrder, keyword: '' }
}

export function peelAll(draft: DockDraft): DockDraft {
  return {
    ...draft,
    stickers: draft.stickers.map(({ turn }) => ({ turn, at: null })),
    order: defaultOrder,
  }
}

export function bringToFront(draft: DockDraft, index: number): DockDraft {
  if (!placed(draft.stickers[index]) || draft.order.at(-1) === index) return draft
  return { ...draft, order: [...draft.order.filter((i) => i !== index), index] }
}

export function replaceSticker(draft: DockDraft, index: number, sticker: Sticker): DockDraft {
  const stickers = draft.stickers.map((s, i) => (i === index ? sticker : s))
  return bringToFront({ ...draft, stickers }, index)
}

export function rotateSticker(draft: DockDraft, index: number): DockDraft {
  const s = draft.stickers[index],
    turn = (s.turn + 1) % 4
  if (!placed(s)) return replaceSticker(draft, index, { turn, at: null })
  return replaceSticker(draft, index, centered(index, turn, center(shape(index, s))))
}

export function beginYacht(draft: DockDraft, text: string): DockDraft {
  if (draft.phase !== 'dock' || normalizeAnswer(text) !== board.keywords.dock) return draft
  // Preserve the player's own arrangement as the reset point for the second phase.
  return { ...draft, phase: 'yacht', initial: draft.stickers, initialOrder: draft.order, keyword: '' }
}

export function restoreDock(draft?: DockDraft): DockDraft {
  if (!draft || draft.version !== 1 || typeof draft.keyword !== 'string' || draft.keyword.length > 32)
    return initialDock()
  const valid = validStickers(draft.stickers, 'draft')
  const order = restoreOrder(draft.order)
  if (draft.phase === 'dock' && valid) return { ...draft, order }
  if (draft.phase === 'yacht' && validStickers(draft.initial, 'draft')) {
    const restored = { ...draft, order, initialOrder: restoreOrder(draft.initialOrder) }
    return valid ? restored : resetDock(restored)
  }
  return initialDock()
}
