import { normalizeAnswer } from './readings.ts'
import board from './q02_oblique_board_trial.json' with { type: 'json' }
import {
  center,
  centered,
  matchesLayout,
  pieces,
  placed,
  shape,
  snap,
  validStickers,
  type Sticker,
} from './q02Geometry.ts'

export type DockDraft = {
  version: 1
  stickers: Sticker[]
  keyword: string
} & ({ phase: 'dock' } | { phase: 'yacht'; initial: Sticker[] })

export function initialDock(): DockDraft {
  return { version: 1, phase: 'dock', stickers: pieces.map(() => ({ turn: 0, at: null })), keyword: '' }
}

export function resetDock(draft: DockDraft): DockDraft {
  return draft.phase === 'dock' ? initialDock() : { ...draft, stickers: draft.initial, keyword: '' }
}

export function peelAll(draft: DockDraft): DockDraft {
  return { ...draft, stickers: draft.stickers.map(({ turn }) => ({ turn, at: null })) }
}

export function replaceSticker(draft: DockDraft, index: number, sticker: Sticker): DockDraft {
  return { ...draft, stickers: draft.stickers.map((s, i) => (i === index ? sticker : s)) }
}

export function rotateSticker(draft: DockDraft, index: number): DockDraft {
  const s = draft.stickers[index],
    turn = (s.turn + 1) % 4
  if (!placed(s)) return replaceSticker(draft, index, { turn, at: null })
  const candidate = snap(
    draft.phase,
    draft.stickers,
    index,
    centered(index, turn, center(shape(index, s))),
    'rotate',
  )
  return candidate ? replaceSticker(draft, index, candidate) : draft
}

export function beginYacht(draft: DockDraft, text: string): DockDraft {
  if (
    draft.phase !== 'dock' ||
    normalizeAnswer(text) !== board.keywords.dock ||
    !matchesLayout('dock', draft.stickers)
  )
    return draft
  // Preserve the player's own arrangement as the reset point for the second phase.
  return { ...draft, phase: 'yacht', initial: draft.stickers, keyword: '' }
}

export function restoreDock(draft?: DockDraft): DockDraft {
  if (!draft || draft.version !== 1 || typeof draft.keyword !== 'string' || draft.keyword.length > 32)
    return initialDock()
  const valid = validStickers(draft.stickers)
  if (draft.phase === 'dock' && valid) return draft
  if (draft.phase === 'yacht' && validStickers(draft.initial) && matchesLayout('dock', draft.initial)) {
    return valid ? draft : resetDock(draft)
  }
  return initialDock()
}
