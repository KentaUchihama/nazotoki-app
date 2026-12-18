export const seals = { S: 'ほ', A: 'を', B: 'は', C: 'れ', D: 'ど', F: 'い', G: 'て' } as const
export type Seal = keyof typeof seals
export const signals = [
  '-----',
  '.----',
  '..---',
  '...--',
  '....-',
  '.....',
  '-....',
  '--...',
  '---..',
  '----.',
] as const

type Digit = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9
function tag<Id extends string>(id: Id, yards: 6 | 5 | 0, left: Seal, right: Seal | 'T', digit: Digit) {
  return {
    id,
    yards,
    left,
    right,
    mast: yards ? ('square' as const) : ('fore-and-aft' as const),
    code: signals[digit],
  }
}

export const tags = [
  tag('T01', 6, 'S', 'A', 0),
  tag('T02', 6, 'A', 'B', 7),
  tag('T03', 6, 'B', 'C', 1),
  tag('T04', 0, 'C', 'T', 3),
  tag('T05', 6, 'S', 'D', 8),
  tag('T06', 5, 'D', 'F', 9),
  tag('T07', 6, 'F', 'G', 4),
  tag('T08', 0, 'G', 'T', 6),
  tag('T09', 6, 'A', 'D', 2),
  tag('T10', 6, 'B', 'F', 5),
  tag('T11', 6, 'F', 'T', 8),
  tag('T12', 6, 'C', 'G', 4),
  tag('T13', 0, 'D', 'B', 5),
  tag('T14', 0, 'A', 'F', 6),
  tag('T15', 0, 'B', 'G', 2),
  tag('T16', 0, 'S', 'C', 4),
]
export type Tag = (typeof tags)[number]
type TagId = Tag['id']
export const tray: TagId[] = [
  'T07',
  'T13',
  'T01',
  'T15',
  'T05',
  'T09',
  'T04',
  'T11',
  'T02',
  'T16',
  'T06',
  'T08',
  'T12',
  'T03',
  'T14',
  'T10',
]

export const tagById = new Map(tags.map((t) => [t.id, t]))
export type CargoDraft = {
  version: 1
  placed: { id: TagId; open: boolean }[]
  keyword: string
}
export function initialCargo(): CargoDraft {
  return { version: 1, placed: [], keyword: '' }
}

export function placeTag(draft: CargoDraft, id: TagId): CargoDraft {
  if (draft.placed.length >= 4 || draft.placed.some((t) => t.id === id)) return draft
  return { ...draft, placed: [...draft.placed, { id, open: false }] }
}

export function toggleSail(draft: CargoDraft, index: number): CargoDraft {
  return {
    ...draft,
    placed: draft.placed.map((tag, i) => (i === index ? { ...tag, open: !tag.open } : tag)),
  }
}

export function removeTags(draft: CargoDraft, all = false): CargoDraft {
  return { ...draft, placed: all ? [] : draft.placed.slice(0, -1) }
}

export function restoreCargo(draft?: CargoDraft): CargoDraft {
  if (!draft || draft.version !== 1) return initialCargo()
  const { placed, keyword } = draft
  const valid =
    Array.isArray(placed) &&
    placed.length <= 4 &&
    placed.every((t) => t && tagById.has(t.id) && typeof t.open === 'boolean') &&
    new Set(placed.map((t) => t.id)).size === placed.length
  return {
    version: 1,
    placed: valid ? placed : [],
    keyword: typeof keyword === 'string' && keyword.length <= 32 ? keyword : '',
  }
}
