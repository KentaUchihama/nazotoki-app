import { memo, useEffect, useRef, useState, type PointerEvent } from 'react'
import { RotateCcw, TrainFront } from 'lucide-react'
import { letterCells, movePanel, resetRailway, type RailwayDraft } from './q01.ts'
import {
  boardHeight,
  bridgeLength,
  bridgeWidth,
  cellSize,
  fixedLength,
  fixedTracks,
  minOffset,
  maxOffset,
  panels,
  rowHeight,
  sleeperWidth,
  type Track,
} from './q01Geometry.ts'
import './railway.css'

type Props = { draft: RailwayDraft; onChange?: (draft: RailwayDraft) => void }
type Drag = {
  id: number
  pointer: number
  originX: number
  originY: number
  boardTop: number
  axis?: 'x' | 'y'
  x: number
  y: number
  clientY: number
}
const width = 40
const height = boardHeight + fixedLength * 2
const clamp = (x: number, min: number, max: number) => Math.max(min, Math.min(max, x))

function TrackLine({ track }: { track: Track }) {
  const points = track.map((p) => p.join(',')).join(' ')
  return (
    <g fill="none">
      <polyline points={points} className="ties" strokeWidth={sleeperWidth} />
      <polyline points={points} className="rails" />
      <polyline points={points} className="gap" />
    </g>
  )
}

// Every crossing is perpendicular. The horizontal line continues straight over the deck.
function Bridge({ x, y }: { x: number; y: number }) {
  const edge = bridgeLength / 2
  return (
    <g className="rail-bridge" transform={`translate(${x} ${y})`}>
      <rect x={-edge} y={-bridgeWidth / 2} width={bridgeLength} height={bridgeWidth} />
      <path d={`M${-edge} -.42 h${bridgeLength} M${-edge} .42 h${bridgeLength}`} />
      <TrackLine
        track={[
          [-edge, 0],
          [edge, 0],
        ]}
      />
    </g>
  )
}

const PanelArt = memo(function PanelArt({ id, entry }: { id: number; entry: string }) {
  const panel = panels[id]
  const cells = letterCells(panel, entry)
  return (
    <>
      {cells.map(({ x, y }) => (
        <rect
          key={x}
          className="rail-cell"
          x={x - cellSize / 2}
          y={y - cellSize / 2}
          width={cellSize}
          height={cellSize}
          rx=".14"
        />
      ))}
      {panel.tracks.map((track, i) => (
        <TrackLine key={i} track={track} />
      ))}
      {panel.bridges.map(([x, y]) => (
        <Bridge key={x + ',' + y} x={x} y={y} />
      ))}
      {cells.map(({ x, y, letter }) => (
        <text key={x} x={x} y={y} textAnchor="middle" dy=".36em">
          {letter}
        </text>
      ))}
    </>
  )
})

function dragTo(drag: Drag, clientX: number, clientY: number, rect: DOMRect, draft: RailwayDraft): Drag {
  const dx = clientX - drag.originX,
    dy = clientY - drag.originY
  let axis = drag.axis
  if (!axis && Math.max(Math.abs(dx), Math.abs(dy)) >= 5) {
    if (Math.abs(dx) > Math.abs(dy) * 1.25) axis = 'x'
    else if (Math.abs(dy) > Math.abs(dx) * 1.25) axis = 'y'
  }
  const x = draft.offsets[drag.id],
    y = draft.order.indexOf(drag.id)
  return {
    ...drag,
    axis,
    clientY,
    x: axis === 'x' ? clamp(x + (dx * width) / rect.width, minOffset, maxOffset) : x,
    y:
      axis === 'y'
        ? clamp(
            y + ((dy + drag.boardTop - rect.top) * height) / rect.height / rowHeight,
            0,
            panels.length - 1,
          )
        : y,
  }
}

function Board({ draft, onChange }: Props) {
  const board = useRef<SVGSVGElement>(null)
  const [selected, select] = useState(draft.order[0])
  const [drag, setDrag] = useState<Drag | null>(null)
  const index = draft.order.indexOf(selected)
  const offset = draft.offsets[selected]
  const preview = drag?.axis === 'y' ? movePanel(draft, drag.id, Math.round(drag.y), drag.x) : draft
  const moving = drag?.axis === 'y' ? drag.id : null
  const layers =
    moving === null ? preview.order : [...preview.order.filter((id) => id !== moving), moving]

  // Keep a captured row reachable past the viewport on small phones.
  useEffect(() => {
    if (drag?.axis !== 'y') return
    const svg = board.current!
    const scroll = svg.closest<HTMLElement>('.scroller')
    if (!scroll) return
    const bounds = scroll.getBoundingClientRect()
    const speed =
      drag.clientY < bounds.top + 100 && drag.clientY < drag.originY
        ? -8
        : drag.clientY > bounds.bottom - 54 && drag.clientY > drag.originY
          ? 8
          : 0
    if (!speed) return
    const frame = requestAnimationFrame(() => {
      if (speed < 0 ? drag.y <= 0 : drag.y >= panels.length - 1) return
      const previous = scroll.scrollTop
      scroll.scrollTop += speed
      if (scroll.scrollTop === previous) return
      const rect = svg.getBoundingClientRect()
      setDrag((current) =>
        current === drag ? dragTo(drag, drag.originX, drag.clientY, rect, draft) : current,
      )
    })
    return () => cancelAnimationFrame(frame)
  }, [drag, draft])

  function begin(event: PointerEvent<SVGGElement>, id: number) {
    if (!onChange || !event.isPrimary || event.button !== 0 || drag) return
    const svg = board.current!
    svg.setPointerCapture(event.pointerId)
    select(id)
    setDrag({
      id,
      pointer: event.pointerId,
      originX: event.clientX,
      originY: event.clientY,
      clientY: event.clientY,
      boardTop: svg.getBoundingClientRect().top,
      x: draft.offsets[id],
      y: draft.order.indexOf(id),
    })
  }
  function slide(event: PointerEvent<SVGSVGElement>, release: boolean) {
    if (!drag || event.pointerId !== drag.pointer) return
    const next = dragTo(
      drag,
      event.clientX,
      event.clientY,
      event.currentTarget.getBoundingClientRect(),
      draft,
    )
    if (!release) return setDrag(next)
    setDrag(null)
    if (next.axis) onChange?.(movePanel(draft, next.id, Math.round(next.y), next.x))
  }
  function step(label: string, dx: number, dy: number) {
    const target = index + dy
    return (
      <button
        type="button"
        aria-label={`小問${selected + 1}を${label}へ`}
        disabled={
          !!drag ||
          target < 0 ||
          target >= panels.length ||
          offset + dx < minOffset ||
          offset + dx > maxOffset
        }
        onClick={() => {
          if (dy)
            board.current?.parentElement
              ?.querySelectorAll('.rail-tabs button')
              [target]?.scrollIntoView({ block: 'nearest' })
          onChange?.(movePanel(draft, selected, target, offset + dx))
        }}
      >
        {label}
      </button>
    )
  }

  return (
    <div className="rail-board">
      {onChange && (
        <div className="rail-controls">
          <span>小問 {selected + 1}</span>
          {step('上', 0, -1)}
          {step('下', 0, 1)}
          {step('左', -1, 0)}
          {step('右', 1, 0)}
        </div>
      )}
      <div className="rail-map">
        <div className="rail-tabs">
          {preview.order.map((id) =>
            onChange ? (
              <button
                key={id}
                type="button"
                aria-pressed={id === selected}
                aria-label={`小問${id + 1}を選択`}
                onClick={() => select(id)}
              >
                {id + 1}
              </button>
            ) : (
              <span key={id}>{id + 1}</span>
            ),
          )}
        </div>
        <svg
          ref={board}
          viewBox={`-4 ${-fixedLength} ${width} ${height}`}
          role="img"
          aria-label="線路と文字マス。左の番号は小問に対応します。"
          onPointerMove={(event) => slide(event, false)}
          onPointerUp={(event) => slide(event, true)}
          onLostPointerCapture={() => setDrag(null)}
          onPointerCancel={() => setDrag(null)}
        >
          {fixedTracks.map((track, i) => (
            <TrackLine key={i} track={track} />
          ))}
          {layers.map((id) => {
            const row = preview.order.indexOf(id)
            const x = drag?.id === id ? drag.x : draft.offsets[id]
            const y = moving === id && drag ? drag.y : row
            return (
              <g
                key={id}
                className="rail-row"
                transform={`translate(0 ${y * rowHeight})`}
                onPointerDown={(event) => begin(event, id)}
              >
                <rect x="-4" width={width} height={rowHeight} className="rail-bed" />
                <g className="rail-panel" transform={`translate(${x} 0)`} pointerEvents="none">
                  <PanelArt id={id} entry={draft.entries[id]} />
                </g>
              </g>
            )
          })}
        </svg>
      </div>
    </div>
  )
}

export function Railway({ draft, onChange }: Props) {
  return (
    <div className="railway">
      <ol className="rail-clues">
        {panels.map(({ clue, centers }, i) => (
          <li key={i}>
            <label>
              <span className="rail-num">{i + 1}</span>
              <span>{clue}</span>
              <input
                type="text"
                value={draft.entries[i]}
                readOnly={!onChange}
                autoComplete="off"
                spellCheck={false}
                maxLength={32}
                placeholder={centers.length + '文字'}
                onChange={(event) => {
                  const entries = [...draft.entries]
                  entries[i] = event.target.value
                  onChange?.({ ...draft, entries })
                }}
              />
            </label>
          </li>
        ))}
      </ol>
      {onChange && (
        <>
          <p className="rail-note">漢字の読みがマスに出ないときは、かなで入力してください。</p>
          <div className="rail-tools">
            <span>
              <TrainFront size={17} aria-hidden="true" />
              線路を指で動かす
            </span>
            <button
              type="button"
              aria-label="配置をリセット"
              onClick={() => onChange(resetRailway(draft))}
            >
              <RotateCcw size={15} aria-hidden="true" />
              配置をリセット
            </button>
          </div>
          <p className="rail-help">
            左の番号をタップすると段を選べます。番号の上をなぞると画面がスクロールします。
          </p>
        </>
      )}
      <Board draft={draft} onChange={onChange} />
    </div>
  )
}
