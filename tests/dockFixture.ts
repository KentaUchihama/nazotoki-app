import verified from './q02_oblique_verified.json' with { type: 'json' }
import { beginYacht, initialDock, type DockDraft } from '../src/q02.ts'
import type { Phase, Placement } from '../src/q02Geometry.ts'

// Independent fixture from the verifier, rather than the board's answer table.
export function solution(phase: Phase) {
  const stickers: Placement[] = []
  for (const [id, angle, x, y] of verified.checks[phase].solutions[0]) {
    const [dx, dy] = phase === 'dock' ? verified.dock_offset : [0, 0]
    stickers[id - 1] = { turn: angle / 90, at: [x + dx, y + dy] }
  }
  return stickers
}
export function finishedYacht(keyword: string): DockDraft {
  const dock = { ...initialDock(), stickers: solution('dock') }
  return { ...beginYacht(dock, 'ふねをつくれ'), stickers: solution('yacht'), keyword }
}
