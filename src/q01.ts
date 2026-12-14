import { normalizeAnswer } from './readings.ts'

export type Point = readonly [number, number]
type Track = readonly Point[]
type Panel = {
  clue: string
  reading: string
  y: number
  centers: number[]
  tracks: Track[]
}

export const fixedTracks: Track[] = [
  [
    [1, -1],
    [1, 0],
  ],
  [
    [9, -1],
    [9, 0],
  ],
]
export const panels: Panel[] = [
  {
    clue: '鉄道の建設が始まった元号',
    reading: 'めいじ',
    y: 0,
    centers: [0, 2, 4],
    tracks: [
      [
        [1, 0],
        [1, 2],
      ],
      [
        [3, 2],
        [3, 1],
        [5, 1],
        [5, 2],
      ],
      [
        [9, 0],
        [9, 2],
      ],
    ],
  },
  {
    clue: '鉄道資材を船から降ろすことを表した言葉',
    reading: 'りくあげ',
    y: 2,
    centers: [8, 10, 12, 14],
    tracks: [
      [
        [1, 0],
        [1, 2],
      ],
      [
        [3, 0],
        [3, 2],
      ],
      [
        [5, 0],
        [5, 2],
      ],
      [
        [7, 2],
        [7, 1],
        [9, 1],
        [9, 0],
      ],
    ],
  },
  {
    clue: '横浜と最初に鉄道で結ばれた場所',
    reading: 'しながわ',
    y: 4,
    centers: [2, 4, 6, 8],
    tracks: [
      [
        [1, 0],
        [1, 2],
      ],
      [
        [3, 0],
        [3, 2],
      ],
      [
        [5, 0],
        [5, 2],
      ],
      [
        [7, 0],
        [7, 2],
      ],
    ],
  },
  {
    clue: '鉄道資材が陸揚げされた港の名前',
    reading: 'よこはまこう',
    y: 6,
    centers: [-2, 0, 2, 4, 6, 8],
    tracks: [
      [
        [1, 0],
        [1, 1],
        [3, 1],
        [3, 0],
      ],
      [
        [5, 0],
        [5, 2],
      ],
      [
        [7, 0],
        [7, 2],
      ],
    ],
  },
  {
    clue: 'この地に建設された初代の駅の名前（初代を除く）',
    reading: 'よこはまえき',
    y: 8,
    centers: [0, 2, 4, 6, 8, 10],
    tracks: [
      [
        [5, 0],
        [5, 1],
        [7, 1],
        [7, 0],
      ],
    ],
  },
]

export function trackPath(track: Track) {
  return track
    .map(([x, y], i) => {
      if (i === 0) return `M${x} ${y}`
      if (track[i - 1][0] === x) return 'V' + y
      if (track[i - 1][1] === y) return 'H' + x
      throw Error('Diagonal track')
    })
    .join(' ')
}

export type RailwayDraft = { entries: string[]; offsets: number[]; keyword: string }

export function initialRailway(): RailwayDraft {
  return { entries: panels.map(() => ''), offsets: [1, -1, 1, 0, -1], keyword: '' }
}

function validOffsets(offsets: number[]) {
  return (
    Array.isArray(offsets) &&
    offsets.length === panels.length &&
    offsets.every((value) => value === -1 || value === 0 || value === 1)
  )
}

export function validRailway(draft: RailwayDraft) {
  return (
    !!draft &&
    validOffsets(draft.offsets) &&
    Array.isArray(draft.entries) &&
    draft.entries.length === panels.length &&
    draft.entries.every((value) => typeof value === 'string' && value.length <= 32) &&
    typeof draft.keyword === 'string' &&
    draft.keyword.length <= 32
  )
}

// Only the rail ends at a seam count. Interior bends and letters do not participate.
function ends(tracks: Track[], edge: number, offset: number) {
  return tracks
    .flatMap((track) => [track[0], track[track.length - 1]])
    .filter(([, y]) => y === edge)
    .map(([x]) => x + offset)
    .sort((a, b) => a - b)
}

export function connected(offsets: number[]) {
  if (!validOffsets(offsets)) return false
  let previous = ends(fixedTracks, 0, 0)
  for (const [i, panel] of panels.entries()) {
    const top = ends(panel.tracks, 0, offsets[i])
    if (previous.length !== top.length || previous.some((x, j) => x !== top[j])) return false
    previous = ends(panel.tracks, 2, offsets[i])
  }
  return previous.length === 0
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

export function letterCells(panel: Panel, input: string) {
  const letters = Array.from(panelReading(input))
  return panel.centers.map((x, index) => ({
    x,
    y: 1,
    letter: /[ぁ-ゖー]/u.test(letters[index] ?? '') ? letters[index] : '',
  }))
}

export function railwayComplete(draft: RailwayDraft) {
  return (
    validRailway(draft) &&
    connected(draft.offsets) &&
    panels.every((panel, i) => panelReading(draft.entries[i]) === panel.reading)
  )
}
