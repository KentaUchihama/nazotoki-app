import { useId, useRef, useState, type PointerEvent } from 'react'
import { RotateCw, RotateCcw, Undo2, Layers2, Scan } from 'lucide-react'
import {
  centered,
  constrainToMat,
  fontSize,
  letters,
  mat,
  outlines,
  paper,
  pieces,
  placed,
  shape,
  snap,
  windowRadius,
  type Phase,
  type Placement,
  type Point,
  type Polygon,
} from './q02Geometry.ts'
import {
  bringToFront,
  peelAll,
  replaceSticker,
  resetDock,
  rotateSticker,
  type DockDraft,
} from './q02.ts'
import './dock.css'

const path = (points: Polygon) => 'M' + points.map((p) => p.join(' ')).join('L') + 'Z'
const position = ({ turn, at: [x, y] }: Placement) => `translate(${x}px,${y}px) rotate(${turn * 90}deg)`

function PaperArt({ phase }: { phase: Phase }) {
  return (
    <g className="dock-drawing">
      <path d={path(paper)} className="dock-paper" />
      <path className="dock-target" d={path(outlines[phase])} />
      <g className="dock-letters" fontSize={fontSize} textAnchor="middle">
        {letters.map(({ x, y, text }) => (
          <text key={x + ',' + y} x={x} y={y} dy=".36em">
            {text}
          </text>
        ))}
      </g>
    </g>
  )
}

export function DockDrawing() {
  return (
    <svg
      className="dock-document"
      viewBox="-.5 -.5 14 8"
      role="img"
      aria-label="第二号ドックの輪郭と台紙の文字"
    >
      <PaperArt phase="dock" />
    </svg>
  )
}

// Each tray slot accommodates all four turns at exactly the same scale as the paper.
// The order in the tray is unrelated to either completed arrangement.
const trayTop = mat.bottom
const trayBottom = 19.1
const slots = [
  [0, -0.3, 8.45, 5.25, 5.25],
  [9, 4.95, 8.45, 4.2, 4.2],
  [4, 9.15, 8.45, 4.15, 4.2],
  [2, -0.3, 13.7, 4.25, 5.1],
  [1, 4.95, 12.65, 3.05, 2.85],
  [6, 8, 12.65, 2.65, 2.85],
  [3, 10.65, 12.65, 2.65, 2.85],
  [7, 3.95, 15.5, 3.12, 3.3],
  [5, 7.07, 15.5, 3.12, 3.3],
  [8, 10.19, 15.5, 3.11, 3.3],
].sort(([a], [b]) => a - b)
function trayPose(index: number, turn: number, trayShift: number) {
  const [, x, y, w, h] = slots[index]
  return centered(index, turn, [x + w / 2, y + h / 2 + trayShift])
}

// Fit overhanging corners without moving the pivot or changing the scale of
// individual pieces. Use committed poses so the viewport stays still during drag.
function boardFrame(stickers: DockDraft['stickers']) {
  const points = stickers.flatMap((s, i) => (placed(s) ? shape(i, s) : []))
  const left = Math.min(mat.left, ...points.map(([x]) => x - 0.1))
  const right = Math.max(mat.right, ...points.map(([x]) => x + 0.1))
  const top = Math.min(mat.top, ...points.map(([, y]) => y - 0.1))
  const trayShift = Math.max(0, ...points.map(([, y]) => y + 0.1 - trayTop))
  return { trayShift, viewBox: `${left} ${top} ${right - left} ${trayBottom + trayShift - top}` }
}

// An even-odd hole in the actual paint lets whatever is underneath show through.
const artwork = pieces.map(({ outline, window }) => {
  const r = windowRadius
  const hole = window
    ? `M${window[0] - r} ${window[1]}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`
    : ''
  return path(outline) + hole
})

type Drag = {
  index: number
  pointer: number
  start: Point
  origin: Placement
}
type Moving = { index: number; free: Placement; candidate: Placement | null }
type Props = { draft: DockDraft; onChange?: (draft: DockDraft) => void }

export function DockPuzzle({ draft, onChange }: Props) {
  const [selected, select] = useState<number | null>(null)
  const [moving, move] = useState<Moving | null>(null)
  const [settling, settle] = useState<number | null>(null)
  const [notice, notify] = useState('')
  const drag = useRef<Drag | null>(null)
  const svg = useRef<SVGSVGElement>(null)
  const { stickers, phase } = draft
  const { trayShift, viewBox } = boardFrame(stickers)
  const active = selected === null ? null : stickers[selected]
  const count = stickers.filter(placed).length
  const ink = useId()
  const indices = draft.order.filter((i) => i !== selected)
  if (selected !== null) indices.push(selected)

  function choose(index: number) {
    select(index)
    settle(null)
    notify('')
    const next = bringToFront(draft, index)
    if (next !== draft) onChange?.(next)
  }

  function pick(index: number, event: PointerEvent) {
    if (!onChange || drag.current || !event.isPrimary || event.button !== 0) return
    const s = stickers[index]
    const origin = placed(s) ? s : trayPose(index, s.turn, trayShift)
    svg.current!.setPointerCapture(event.pointerId)
    drag.current = { index, pointer: event.pointerId, start: [event.clientX, event.clientY], origin }
    choose(index)
  }
  function cancel() {
    drag.current = null
    move(null)
  }
  function slide(event: PointerEvent<SVGSVGElement>, released: boolean) {
    const start = drag.current
    if (!start || start.pointer !== event.pointerId) return
    const { index, origin } = start
    const dx = event.clientX - start.start[0],
      dy = event.clientY - start.start[1]
    // A resting finger can drift several CSS pixels during a long press.
    const threshold = event.pointerType === 'touch' ? 8 : 3
    if (!moving && Math.hypot(dx, dy) < threshold) {
      if (released) cancel()
      return
    }
    const matrix = event.currentTarget.getScreenCTM()!.inverse()
    const delta = new DOMPoint(dx, dy, 0, 0).matrixTransform(matrix)
    const free: Placement = { turn: origin.turn, at: [origin.at[0] + delta.x, origin.at[1] + delta.y] }
    const drop = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix)
    const frame = event.currentTarget.getBoundingClientRect()
    const overMat =
      drop.y < trayTop + trayShift &&
      event.clientY >= frame.top &&
      event.clientX >= frame.left &&
      event.clientX <= frame.right
    const candidate = overMat ? snap(phase, stickers, index, constrainToMat(index, free)) : null
    if (!released) {
      move({ index, free, candidate })
      return
    }
    cancel()
    settle(index)
    if (
      drop.y >= trayTop + trayShift &&
      drop.y <= trayBottom + trayShift &&
      drop.x >= mat.left &&
      drop.x <= mat.right
    ) {
      onChange?.(replaceSticker(draft, index, { turn: origin.turn, at: null }))
    } else if (candidate) onChange?.(replaceSticker(draft, index, candidate))
    else notify('ここには貼れません')
  }

  function update(next: DockDraft) {
    if (drag.current) return
    settle(null)
    notify('')
    onChange?.(next)
  }
  function rotate() {
    if (selected !== null) update(rotateSticker(draft, selected))
  }
  function clear(reset: boolean) {
    if (drag.current) return
    select(null)
    update(reset ? resetDock(draft) : peelAll(draft))
  }

  return (
    <div className="dock-work">
      {onChange && (
        <div className="dock-guide">
          <p>指で動かし、タップで選択。緑の部分にも、ほかのシールの上にも貼れます。</p>
          <button
            type="button"
            onClick={() => svg.current?.parentElement?.scrollIntoView({ block: 'center' })}
          >
            <Scan size={17} />
            全体を表示
          </button>
        </div>
      )}
      <div className="dock-frame">
        <svg
          ref={svg}
          className="dock-board"
          data-interactive={!!onChange}
          viewBox={viewBox}
          aria-label={phase === 'dock' ? 'ドックの台紙と青いシール' : '船の台紙と青いシール'}
          onContextMenu={onChange ? (e) => e.preventDefault() : undefined}
          onPointerMove={(e) => slide(e, false)}
          onPointerUp={(e) => slide(e, true)}
          onPointerCancel={cancel}
          onLostPointerCapture={cancel}
        >
          <defs>
            <linearGradient id={ink} x1="0" y1="0" x2=".35" y2="1">
              <stop stopColor="#408fbd" />
              <stop offset="1" stopColor="#176293" />
            </linearGradient>
          </defs>
          <PaperArt phase={phase} />
          <g className="dock-tray" transform={`translate(0 ${trayShift})`}>
            <rect x={mat.left} y={trayTop} width={mat.right - mat.left} height={trayBottom - trayTop} />
            <text x=".24" y="8.18">
              シール置き場
            </text>
            <text x="12.77" y="8.18" textAnchor="end" aria-live="polite">
              {notice || `貼付　${count} / ${pieces.length}`}
            </text>
            {slots.map(([i, x, y, w, h]) => (
              <rect
                key={i}
                className="dock-slot"
                data-available={!!onChange && !placed(stickers[i])}
                rx=".14"
                x={x + 0.045}
                y={y + 0.045}
                width={w - 0.09}
                height={h - 0.09}
                onPointerDown={!placed(stickers[i]) ? (e) => pick(i, e) : undefined}
              />
            ))}
          </g>
          {moving?.candidate && (
            <path
              className="dock-preview"
              d={artwork[moving.index]}
              fillRule="evenodd"
              style={{ transform: position(moving.candidate) }}
            />
          )}
          {indices.map((i) => {
            const s = stickers[i]
            const floating = moving?.index === i
            const pose = floating ? moving.free : placed(s) ? s : trayPose(i, s.turn, trayShift)
            return (
              <g
                key={i}
                className="dock-sticker"
                data-moving={floating}
                data-placed={placed(s)}
                data-snap={settling === i}
                style={{ transform: position(pose) }}
                onPointerDown={(e) => pick(i, e)}
                role={onChange ? 'button' : 'img'}
                tabIndex={onChange ? 0 : undefined}
                aria-pressed={onChange ? selected === i : undefined}
                aria-label={`シール${i + 1}、${placed(s) ? '作業面' : '置き場'}、${s.turn * 90}度`}
                onKeyDown={(e) => {
                  if (onChange && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault()
                    choose(i)
                  }
                }}
              >
                <path d={artwork[i]} fillRule="evenodd" fill={`url(#${ink})`} />
                <path d={path(pieces[i].outline)} className="dock-edge" />
              </g>
            )
          })}
          {phase === 'yacht' && <path className="dock-trace" d={path(outlines.yacht)} />}
        </svg>
        {onChange && (
          <div className="dock-controls">
            <button type="button" disabled={!active || !!moving} onClick={rotate}>
              <RotateCw />
              90°回転
            </button>
            <button
              type="button"
              disabled={!active?.at || !!moving}
              onClick={() => {
                if (selected !== null && active)
                  update(replaceSticker(draft, selected, { turn: active.turn, at: null }))
              }}
            >
              <Undo2 />
              戻す
            </button>
            <button type="button" disabled={!count || !!moving} onClick={() => clear(false)}>
              <Layers2 />
              すべて剥がす
            </button>
            <button type="button" disabled={!!moving} onClick={() => clear(true)}>
              <RotateCcw />
              リセット
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
