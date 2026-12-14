import { normalizeAnswer } from './readings.ts'
import { connected, minOffset, maxOffset, panels, validLayout, type Layout } from './q01Geometry.ts'

export type RailwayDraft = Layout & {
  version: 9
  initial: Layout
  entries: string[]
  keyword: string
}

function farEnough({ order, offsets }: Layout) {
  return (
    order.filter((id, index) => panels[id].row !== index).length >= 3 &&
    offsets.filter((x) => x !== 0).length >= 4
  )
}

export function initialRailway(): RailwayDraft {
  const order = panels.map((_, id) => id)
  let offsets: number[]
  do {
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[order[i], order[j]] = [order[j], order[i]]
    }
    offsets = panels.map(() => minOffset + Math.floor(Math.random() * (maxOffset - minOffset + 1)))
  } while (!farEnough({ order, offsets }))
  const initial = { order, offsets }
  return {
    version: 9,
    initial,
    order: [...order],
    offsets: [...offsets],
    entries: panels.map(() => ''),
    keyword: '',
  }
}

export function resetRailway(draft: RailwayDraft): RailwayDraft {
  return { ...draft, order: [...draft.initial.order], offsets: [...draft.initial.offsets], keyword: '' }
}

export function movePanel(draft: RailwayDraft, id: number, index: number, x: number): RailwayDraft {
  const order = [...draft.order]
  order.splice(order.indexOf(id), 1)
  order.splice(Math.max(0, Math.min(order.length, index)), 0, id)
  const offsets = [...draft.offsets]
  offsets[id] = Math.max(minOffset, Math.min(maxOffset, Math.round(x)))
  return { ...draft, order, offsets }
}

function validText(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 32
}
function validInputs(draft: RailwayDraft) {
  return (
    Array.isArray(draft.entries) &&
    draft.entries.length === panels.length &&
    draft.entries.every(validText) &&
    validText(draft.keyword)
  )
}
function validRailway(draft: RailwayDraft) {
  return (
    !!draft &&
    draft.version === 9 &&
    !!draft.initial &&
    validLayout(draft.initial) &&
    farEnough(draft.initial) &&
    validLayout(draft) &&
    validInputs(draft)
  )
}

export function restoreRailway(saved?: RailwayDraft) {
  if (saved && validRailway(saved)) return saved
  // Pre-v9 has the same five fields but no order and incompatible horizontal stops.
  const fresh = initialRailway()
  if (saved && validInputs(saved)) {
    fresh.entries = saved.entries
    fresh.keyword = saved.keyword
  }
  if (saved?.version === 9 && saved.initial && validLayout(saved.initial) && farEnough(saved.initial)) {
    return {
      ...fresh,
      initial: saved.initial,
      order: [...saved.initial.order],
      offsets: [...saved.initial.offsets],
    }
  }
  return fresh
}

// Transliterate independently of the clue, so moving an answer to another row
// never changes the reading or gives a correctness indication.
const readings: Record<string, string> = {
  明治: 'めいじ',
  大正: 'たいしょう',
  昭和: 'しょうわ',
  平成: 'へいせい',
  令和: 'れいわ',
  陸揚げ: 'りくあげ',
  陸揚: 'りくあげ',
  陸上げ: 'りくあげ',
  陸: 'りく',
  揚げ: 'あげ',
  荷揚げ: 'にあげ',
  荷下ろし: 'におろし',
  荷卸し: 'におろし',
  品川: 'しながわ',
  新橋: 'しんばし',
  東京: 'とうきょう',
  川崎: 'かわさき',
  横浜: 'よこはま',
  横濱: 'よこはま',
  港: 'こう',
  駅: 'えき',
  驛: 'えき',
}
const terms = new RegExp(
  Object.keys(readings)
    .sort((a, b) => b.length - a.length)
    .join('|'),
  'gu',
)

export function panelReading(input: string) {
  return normalizeAnswer(input).replace(terms, (term) => readings[term])
}

export function letterCells(panel: (typeof panels)[number], input: string) {
  const letters = Array.from(panelReading(input))
  return panel.centers.map(([x, y], index) => ({
    x,
    y,
    letter: /[ぁ-ゖー]/u.test(letters[index] ?? '') ? letters[index] : '',
  }))
}

export function railwayComplete(draft: RailwayDraft) {
  return (
    validRailway(draft) &&
    connected(draft) &&
    panels.every((panel, i) => panelReading(draft.entries[i]) === panel.reading)
  )
}
