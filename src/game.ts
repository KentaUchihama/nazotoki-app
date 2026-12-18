import { normalizeAnswer } from './readings.ts'
import { initialCargo, restoreCargo, type CargoDraft } from './cargo/tags.ts'
import { initialFreight, restoreFreight, type FreightDraft } from './freight/wagons.ts'
import { initialRailway, restoreRailway, type RailwayDraft } from './q01.ts'
import { beginYacht, initialDock, restoreDock, type DockDraft } from './q02.ts'
import { scenes, type Message, type Puzzle, type Scene } from './story.ts'
import type { Doc, Place } from './materials.ts'

export const saveKey = 'yokohama-1913:v2'
type Result = 'solved' | 'skipped'
export type State = {
  schemaVersion: 2
  currentEventId: string
  shown: number
  results: Record<string, Result>
  hints: Record<string, number>
  q01?: RailwayDraft
  q02?: DockDraft | null
  q04?: CargoDraft
  q05?: FreightDraft
}
// A chapter break following a reply has no incoming message to reveal.
function initialShown(scene: Scene) {
  return Math.min(1, scene.messages.length)
}
export function start(): State {
  return {
    schemaVersion: 2,
    currentEventId: scenes[0].id,
    shown: initialShown(scenes[0]),
    results: {},
    hints: {},
  }
}
export function current(state: State) {
  return scenes.find((s) => s.id === state.currentEventId)!
}
export function ready(state: State) {
  return state.shown === current(state).messages.length
}
// Final lines already wait for a reply, a document or another explicit action.
export function deliveryFor(state: State) {
  const messages = current(state).messages
  const next = messages[state.shown]
  if (!next) return { type: 'action' } as const
  // After a correct answer, the discovery is the last line until the player taps.
  if (state.shown === 0) return { type: 'tap' } as const

  const line = messages[state.shown - 1]
  const length = 'text' in line ? Array.from(line.text.trim()).length : 0
  if (length >= 36 || (line.type === 'message' && line.important)) return { type: 'tap' } as const

  const readingTime = length ? 600 + 80 * length : 1200
  const pause = next.type === 'message' && next.important ? 650 : 0
  return { type: 'auto', delay: readingTime + pause } as const
}

export function reveal(state: State): State {
  const length = current(state).messages.length
  return { ...state, shown: Math.min(state.shown + 1, length) }
}
export function isCorrect(p: Puzzle, input: string) {
  if (p.id === 'Q04') return input.trim().replace(/[０-９]/g, (n) => n.normalize('NFKC')) === p.answer
  const normal = normalizeAnswer(input)
  return normal === p.answer || p.aliases.some((alias) => normal === normalizeAnswer(alias))
}
export function hint(state: State): State {
  const a = current(state).action
  if (!ready(state) || a.type !== 'puzzle') return state
  const p = a.question
  const level = Math.min(p.hints.length, (state.hints[p.id] || 0) + 1)
  return { ...state, hints: { ...state.hints, [p.id]: level } }
}
export type Command =
  | { type: 'answer'; text: string }
  | { type: 'skip' | 'arrive' | 'reply' | 'next' | 'nextChapter' | 'read' }
export function advance(state: State, cmd: Command): State {
  const scene = current(state)
  const a = scene.action
  if (!ready(state) || a.type === 'ending') return state
  let results = state.results
  if (a.type === 'puzzle') {
    const skipped = cmd.type === 'skip'
    if (!skipped) {
      if (cmd.type !== 'answer') return state
      // The final keyword always takes precedence over any optional intermediate step.
      if (!isCorrect(a.question, cmd.text)) {
        if (a.question.id !== 'Q02' || state.q02?.phase === 'yacht') return state
        const dock = state.q02 ?? initialDock()
        const q02 = beginYacht(dock, cmd.text)
        return q02 === dock ? state : { ...state, q02 }
      }
    }
    results = { ...results, [a.question.id]: skipped ? 'skipped' : 'solved' }
  } else if (cmd.type !== a.type) return state
  const next = scenes[scenes.indexOf(scene) + 1]
  const shown = cmd.type === 'answer' ? 0 : initialShown(next)
  const updated = { ...state, results, currentEventId: next.id, shown }
  if (next.action.type === 'puzzle' && next.action.question.id === 'Q01') updated.q01 = initialRailway()
  if (next.id === 'dock') updated.q02 = initialDock()
  if (next.id === 'memory') updated.q04 = initialCargo()
  if (next.id === 'rail') updated.q05 = initialFreight()
  return updated
}

export type Line =
  | Message
  | { type: 'chapter'; chapter: number }
  | { type: 'result'; puzzle: Puzzle; result: Result }
  | { type: 'visit'; place: Place }

// Rebuild all unlocks from a single cursor. No extra side effects on reload.
export function historyOf(state: State) {
  const threads: Line[][] = []
  const docs = new Set<Doc>()
  const puzzles: Puzzle[] = []
  const locations: Place[] = []
  let version: Doc | undefined
  for (const scene of scenes) {
    const live = state.currentEventId === scene.id
    const lines = (threads[scene.chapter] ??= [{ type: 'chapter', chapter: scene.chapter }])
    for (const m of scene.messages.slice(0, live ? state.shown : undefined)) {
      lines.push(m)
      if ('doc' in m) {
        docs.add(m.doc)
        if (m.type === 'historyChange' || m.doc === 'old') version = m.doc
      }
    }
    if (live && !ready(state)) break
    const a = scene.action
    if (a.type === 'arrive') locations.push(a.place)
    if (a.type === 'puzzle') puzzles.push(a.question)
    if (live) break
    if (a.type === 'reply') lines.push({ type: 'message', speaker: 'me', text: a.text })
    if (a.type === 'arrive') lines.push({ type: 'visit', place: a.place })
    if (a.type === 'puzzle') {
      const result = state.results[a.question.id]
      lines.push({ type: 'result', puzzle: a.question, result })
      if (result === 'solved') lines.push({ type: 'narration', text: a.question.discovery })
    }
  }
  return { threads, docs: [...docs], puzzles, locations, version }
}
function record(v: unknown) {
  return !!v && typeof v === 'object' && !Array.isArray(v)
}
export function restore(raw: string): State {
  const state: State = JSON.parse(raw)
  const scene = current(state)
  if (
    state.schemaVersion !== 2 ||
    !scene ||
    !Number.isInteger(state.shown) ||
    state.shown < 0 ||
    state.shown > scene.messages.length ||
    !record(state.results) ||
    !record(state.hints)
  )
    throw Error('Invalid save')
  // Existing v2 saves keep their original message counts. Zero also represents
  // the moment before the first message following a solved puzzle.
  if (state.shown === 0 && scene.messages.length) {
    const previous = scenes[scenes.indexOf(scene) - 1]?.action
    if (previous?.type !== 'puzzle' || state.results[previous.question.id] !== 'solved')
      throw Error('Invalid progress')
  }
  // The old dock scene ended at line 2. In experiment, the notebook and Q03
  // were unlocked at lines 2 and 3. Null records an already migrated old result.
  if (scene.id === 'dock') {
    if (state.q02 === undefined && state.shown === 2) state.shown = scene.messages.length
    state.q02 = restoreDock(state.q02 ?? undefined)
  } else if (scene.id === 'experiment' && state.q02 === undefined) {
    if (state.shown === 2) state.shown = 4
    else if (state.shown === 3) state.shown = scene.messages.length
    state.q02 = null
  } else if (!state.results.Q02) delete state.q02
  else if (state.q02) state.q02 = restoreDock(state.q02)
  // Q04 drafts start at the Q03 result. Migrate the three changed stops once,
  // keeping the map, puzzle and handover available if already unlocked.
  if (state.results.Q03) {
    if (state.q04 === undefined) {
      if (scene.id === 'memory' && state.shown === 7) state.shown = scene.messages.length
      if (scene.id === 'box' && state.shown === 1) state.shown = scene.messages.length
      if (scene.id === 'transfer' && state.shown >= 1 && state.shown <= 3) state.shown += 2
    }
    state.q04 = restoreCargo(state.q04)
  } else delete state.q04
  // Old saves reached the Q05 puzzle at rail:2 and the next map at to-bridge:1.
  // Create the worksheet on arrival so new saves at those same lines stay there.
  if (scene.id === 'rail' || state.results.Q05) {
    if (state.q05 === undefined) {
      if (scene.id === 'rail' && state.shown === 2) state.shown = scene.messages.length
      if (scene.id === 'to-bridge' && state.shown === 1) state.shown = scene.messages.length
    }
    state.q05 = restoreFreight(state.q05)
  } else delete state.q05
  const { puzzles } = historyOf(state)
  // Only generate a board for playable Q01. Older completed saves may have no worksheet.
  if (!puzzles.length) delete state.q01
  else if (state.q01 !== undefined || !state.results.Q01) state.q01 = restoreRailway(state.q01)
  // Q01 used to have four hints. Keep fully revealed hints on active and completed saves.
  if (state.hints.Q01 === 4) state.hints.Q01 = 3
  const done = puzzles.filter((p) => scene.action.type !== 'puzzle' || scene.action.question.id !== p.id)
  if (
    Object.keys(state.results).length !== done.length ||
    done.some((p) => !['skipped', 'solved'].includes(state.results[p.id])) ||
    Object.entries(state.hints).some(
      ([id, level]) =>
        !Number.isInteger(level) ||
        !puzzles.some((p) => p.id === id && level > 0 && level <= p.hints.length),
    )
  )
    throw Error('Invalid progress')
  return state
}
