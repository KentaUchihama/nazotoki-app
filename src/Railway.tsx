import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import { RotateCcw, TrainFront } from 'lucide-react'
import {
  fixedTracks,
  initialRailway,
  letterCells,
  panels,
  trackPath,
  type Point,
  type RailwayDraft,
} from './q01.ts'
import './railway.css'

type Props = { draft: RailwayDraft; onChange?: (draft: RailwayDraft) => void }
type Drag = { row: number; pointer: number; start: number; unit: number; position: number }

const clamp = (x: number) => Math.max(-1, Math.min(1, x))
const boardWidth = 20
const boardHeight = 11

function Rails({ tracks }: { tracks: (readonly Point[])[] }) {
  return tracks.map((track, i) => {
    const d = trackPath(track)
    return (
      <g key={i} className="rail-track" fill="none">
        <path d={d} className="ties" />
        <path d={d} className="rails" />
        <path d={d} className="gap" />
      </g>
    )
  })
}

export function Railway({ draft, onChange }: Props) {
  const board = useRef<SVGSVGElement>(null)
  const [drag, setDrag] = useState<Drag | null>(null)
  const [ratio, setRatio] = useState(1)
  // Rows stay finger-sized on narrow phones. Cancel non-uniform SVG scaling for the type.
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      if (width && height) setRatio(width / boardWidth / (height / boardHeight))
    })
    observer.observe(board.current!)
    return () => observer.disconnect()
  }, [])

  function move(row: number, x: number) {
    const offsets = [...draft.offsets]
    offsets[row] = clamp(Math.round(x))
    onChange?.({ ...draft, offsets })
  }
  function begin(event: PointerEvent<SVGGElement>, row: number) {
    if (!onChange || !event.isPrimary || event.button !== 0 || drag) return
    event.currentTarget.setPointerCapture(event.pointerId)
    const unit = board.current!.getBoundingClientRect().width / boardWidth
    setDrag({ row, pointer: event.pointerId, unit, start: event.clientX, position: draft.offsets[row] })
  }
  function slide(event: PointerEvent<SVGGElement>, release: boolean) {
    if (!drag || drag.pointer !== event.pointerId) return
    // One notch per swipe, even if the finger travels past the edge.
    const delta = clamp((event.clientX - drag.start) / drag.unit)
    const position = clamp(draft.offsets[drag.row] + delta)
    if (release) {
      move(drag.row, position)
      setDrag(null)
    } else setDrag({ ...drag, position })
  }
  function buttons(step: number, name: string) {
    if (!onChange) return null
    return (
      <div className="rail-controls">
        {draft.offsets.map((offset, i) => (
          <button
            type="button"
            key={i}
            aria-label={`${i + 1}段目を${name}へ`}
            disabled={offset === step}
            onClick={() => move(i, offset + step)}
          >
            {name}
          </button>
        ))}
      </div>
    )
  }

  return (
    <div className="railway">
      {onChange && (
        <div className="rail-tools">
          <span>
            <TrainFront size={17} aria-hidden="true" />
            各段を左右にスライド
          </span>
          <button
            type="button"
            onClick={() => {
              setDrag(null)
              onChange(initialRailway())
            }}
            aria-label="Q01の入力と線路をリセット"
          >
            <RotateCcw size={15} />
            リセット
          </button>
        </div>
      )}
      <div className="rail-board">
        {buttons(-1, '左')}
        <svg
          ref={board}
          viewBox={`-4 -1 ${boardWidth} ${boardHeight}`}
          preserveAspectRatio="none"
          role="img"
          aria-label="線路と文字マス。上から順に穴埋めの一段目から五段目"
        >
          <Rails tracks={fixedTracks} />
          {panels.map((panel, i) => {
            const cells = letterCells(panel, draft.entries[i])
            const x = drag?.row === i ? drag.position : draft.offsets[i]
            return (
              <g
                key={i}
                className="rail-row"
                transform={`translate(0 ${panel.y})`}
                onPointerDown={(event) => begin(event, i)}
                onPointerMove={(event) => slide(event, false)}
                onPointerUp={(event) => slide(event, true)}
                onLostPointerCapture={() => setDrag(null)}
                onPointerCancel={() => setDrag(null)}
              >
                <rect x="-4" width="20" height="2" className="rail-bed" />
                <g transform={`translate(${x} 0)`} className="rail-panel" pointerEvents="none">
                  {cells.map(({ x, y }) => (
                    <rect
                      key={x}
                      className="rail-cell"
                      x={x - 0.77}
                      y={y - 0.77}
                      width="1.54"
                      height="1.54"
                      rx=".06"
                    />
                  ))}
                  <Rails tracks={panel.tracks} />
                  {cells.map(({ x, y, letter }) => (
                    <text
                      key={x}
                      transform={`translate(${x} ${y}) scale(1 ${ratio})`}
                      textAnchor="middle"
                      dy=".36em"
                    >
                      {letter}
                    </text>
                  ))}
                </g>
              </g>
            )
          })}
        </svg>
        {buttons(1, '右')}
      </div>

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
      {onChange && <p className="rail-note">漢字の読みがマスに出ないときは、かなで入力してください。</p>}
    </div>
  )
}
