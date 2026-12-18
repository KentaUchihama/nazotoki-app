import type { Mark, Shape } from './wagons.ts'

export const markName = { CIRCLE: '丸', DIAMOND: 'ひし形', SQUARE: '四角', NONE: '印なし' }
const outline: Record<Shape, string> = {
  CIRCLE: 'M-10 0a10 10 0 0 1 20 0Z',
  SQUARE: 'M-10 0V-10H10V0Z',
  DIAMOND: 'M-10 0 0-10 10 0Z',
}

// The origin is the middle of the cut. Use the same die on the rim, track and tracing cards.
export function Print({ mark, lower = false }: { mark: Mark; lower?: boolean }) {
  if (mark === 'NONE') return null
  return (
    <path
      d={outline[mark]}
      transform={lower ? 'scale(1 -1)' : undefined}
      fill="currentColor"
      stroke="currentColor"
      strokeWidth=".55"
      strokeLinejoin="round"
    />
  )
}
