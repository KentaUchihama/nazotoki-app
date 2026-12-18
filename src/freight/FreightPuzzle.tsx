import { useRef, useState, type PointerEvent } from 'react'
import { FileText, Map, Rewind, SkipForward } from 'lucide-react'
import { documents, type Doc } from '../materials.ts'
import { initialFreight, moveWagon, printsAt, sleepers, wagonIds, type FreightDraft } from './wagons.ts'
import { markName, Print } from './Print.tsx'
import { useMotion } from './motion.ts'
import { Wheel } from './Wheel.tsx'
import './freight.css'

type Props = { draft: FreightDraft; onChange?: (next: FreightDraft) => void }
const pitch = 30
const width = pitch * (sleepers.length + 2)

function Harbour() {
  return (
    <g aria-hidden="true" strokeLinejoin="round">
      <rect width="420" height="66" fill="#d8e5d3" />
      <path
        d="M0 37 35 22 64 33 93 27 127 41 161 35 202 40 254 26 276 31 309 21 369 35 420 24V58H0Z"
        fill="#aac3b0"
      />
      <path d="M0 44H420V62H0Z" fill="#86aba4" />
      <path d="M8 51h36m8 0h76m10 2h45m19-3h70m14 2h88m9-3h30M114 57h30m85-3h51m42 2h31" stroke="#e9f1d4" />
      <g fill="#547b73">
        <path d="M0 45V26l15-7 16 7v6l14-7 14 7v-5l11-6 14 6v14h30v5ZM34 27l1-19h5l1 20ZM47 25l1-13h5l1 14Z" />
        <path d="M325 45v-4h21V30l15-7 15 7v6h11V22l16-8 17 8v23Z" />
        <path d="M146 38h66l-9 9h-49Zm12 0V29h37v9Zm9-9V17h8v12Zm14 0V20h7v9Z" />
      </g>
      <path
        d="M153 38V13m-7 6h14m41 19V16m-6 6h13m-54-7 14 18m33-14-14 16M109 42V9l-17 33m17-33 25 7-25 21 25-18m0-3v15l-2 2 2 1m180 8V7l19 35M314 7l-25 8 25 21-25-18m0-3v13l-2 2 2 1"
        fill="none"
        stroke="#547b73"
        strokeWidth="1.6"
      />
      <path
        d="M3 32h23m39 0h15m83 2h29m163 1h15m24-8h21"
        stroke="#f5e8c2"
        strokeWidth="4"
        strokeDasharray="4 4"
      />
      <path d="M0 61H420" stroke="#403c2c" strokeWidth="5" />
      <path d="M0 60H420" stroke="#c2a671" strokeWidth="1.6" />
    </g>
  )
}

function Track({
  draft,
  distance,
  onChange,
  follow,
}: Props & {
  distance: number
  follow: (position: number | 'travel') => void
}) {
  const drag = useRef<{ id: number; startX: number; step: number; progress: number } | null>(null)
  function start(e: PointerEvent<SVGSVGElement>) {
    if (!onChange || !e.isPrimary || e.button !== 0) return
    const step = (e.currentTarget.getBoundingClientRect().width * pitch) / width
    drag.current = { id: e.pointerId, startX: e.clientX, step, progress: distance }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const grip = drag.current
    if (!grip || grip.id !== e.pointerId || !onChange) return
    const position = grip.progress + (e.clientX - grip.startX) / grip.step
    follow(Math.max(0, Math.min(sleepers.length, position)))
    const next = moveWagon(draft, position)
    if (next.progress !== draft.progress) onChange(next)
  }
  return (
    <div className="freight-track">
      <svg
        viewBox={`0 0 ${width} 66`}
        className="freight-run"
        role="img"
        aria-label={`貨車${draft.wagon}、${draft.progress}本通過`}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={move}
        onLostPointerCapture={() => {
          drag.current = null
          follow('travel')
        }}
        onContextMenu={(e) => e.preventDefault()}
      >
        <Harbour />
        <g
          transform={`translate(${(distance + 1) * pitch} 0)`}
          stroke="#42291d"
          strokeWidth="1.8"
          strokeLinejoin="round"
        >
          <rect x="-26" y="13" width="52" height="31" rx="1" fill="#9b4025" />
          <path d="M-29 15l4-6h50l4 6Z" fill="#183635" />
          <path d="M-25 23h50m-50 7h50m-50 7h50M-22 15v28m44-28v28" />
          <path d="M-22 18l12 22m32-22L10 40" stroke="#da9461" />
          <path d="M-29 43h58v5h-58Z" fill="#3c3a28" />
          <rect x="-11" y="17" width="22" height="24" rx="1" fill="#fff0c7" />
          <text y="35" stroke="none" fill="#392816" fontSize="18" textAnchor="middle" fontWeight="bold">
            {draft.wagon}
          </text>
          {[-17, 17].map((x) => (
            <g key={x} transform={`translate(${x} 52)`}>
              <circle r="6.8" fill="#223735" />
              <circle r="2.7" fill="#e5b666" stroke="#d39050" />
            </g>
          ))}
        </g>
      </svg>
      <svg viewBox={`0 66 ${width} 136`} role="group" aria-label="線路">
        <g fill="#634c39" stroke="#977350">
          <rect y="98" width={width} height="8" />
          <rect y="145" width={width} height="8" />
        </g>
        {sleepers.map((letter, i) => {
          const marks = i < Math.round(distance) ? printsAt(draft, i) : null
          const description = marks ? `、上は${markName[marks.left]}、下は${markName[marks.right]}` : ''
          return (
            <g
              key={i}
              transform={`translate(${(i + 1.5) * pitch} 0)`}
              role="img"
              aria-label={`${i + 1}本目、${letter}${description}`}
            >
              <rect
                x="-13"
                y="72"
                width="26"
                height="105"
                fill="#ffefc9"
                stroke="#916139"
                strokeWidth="1.3"
                rx="2.5"
              />
              <path d="M-11 76v96m22-96v96" stroke="#ad783a" opacity=".35" />
              {marks && (
                <>
                  <g transform="translate(0 94)">
                    <Print mark={marks.left} />
                  </g>
                  <g transform="translate(0 154)">
                    <Print mark={marks.right} lower />
                  </g>
                </>
              )}
              <text x="0" y="132" fill="#282115" fontSize="23" fontWeight="bold" textAnchor="middle">
                {letter}
              </text>
              <text x="0" y="196" fill="#57412b" fontSize="17" fontWeight="bold" textAnchor="middle">
                {i + 1}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

type FreightProps = Props & { showDoc?: (doc: Doc) => void }

export function FreightPuzzle(props: FreightProps) {
  return <FreightBoard key={props.draft.wagon} {...props} />
}

function FreightBoard({ draft, onChange, showDoc }: FreightProps) {
  // The two wheels, the wagon and its tracks share one continuous distance.
  const [control, setControl] = useState<number | 'travel' | 'slider'>('travel')
  const distance = useMotion(
    draft.progress,
    control === 'slider' ? 'slider' : 'travel',
    typeof control === 'number' ? control : null,
  )
  const thumb = control === 'slider' ? draft.progress : Math.round(distance)
  function drive(position: number, source: 'travel' | 'slider' = 'travel') {
    setControl(source)
    onChange?.(moveWagon(draft, position))
  }
  function adjust(next: FreightDraft) {
    // Changing a wheel returns to the start without playing a reverse run over the gesture.
    setControl(0)
    onChange?.(next)
  }

  return (
    <section className="freight-work" aria-label="貨車の運搬記録" data-editable={!!onChange}>
      {showDoc && (
        <div className="freight-docs">
          <button type="button" onClick={() => showDoc('handover')} aria-haspopup="dialog">
            <FileText size={17} />
            {documents.handover.title}
          </button>
          <button type="button" onClick={() => showDoc('route')} aria-haspopup="dialog">
            <Map size={17} />
            {documents.route.title}
          </button>
        </div>
      )}
      <div className="freight-select" role="group" aria-label="貨車を選択">
        {wagonIds.map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={draft.wagon === id}
            disabled={!onChange}
            onClick={() => id !== draft.wagon && onChange?.(initialFreight(id, draft.keyword))}
          >
            貨車 {id}
          </button>
        ))}
      </div>
      <div className="freight-wheels">
        <Wheel side="left" draft={draft} distance={distance} onChange={onChange ? adjust : undefined} />
        <Wheel side="right" draft={draft} distance={distance} onChange={onChange ? adjust : undefined} />
      </div>
      <Track draft={draft} distance={distance} follow={setControl} onChange={onChange} />
      {onChange && (
        <>
          <label className="freight-distance">
            <span>移動距離</span>
            <input
              type="range"
              min={0}
              max={sleepers.length}
              step={1}
              value={thumb}
              aria-label="移動距離"
              aria-valuetext={`${thumb}本`}
              onChange={(e) => drive(e.target.valueAsNumber, 'slider')}
            />
            <span>
              {Math.round(distance)} / {sleepers.length} 本
            </span>
          </label>
          <div className="freight-controls">
            <button type="button" disabled={!draft.progress} onClick={() => drive(0)}>
              <Rewind size={15} />
              巻き戻す
            </button>
            <button
              type="button"
              disabled={draft.progress === sleepers.length}
              onClick={() => drive(sleepers.length)}
            >
              最後まで進む
              <SkipForward size={15} />
            </button>
            <button type="button" onClick={() => adjust(initialFreight(draft.wagon, draft.keyword))}>
              初期状態に戻す
            </button>
          </div>
        </>
      )}
    </section>
  )
}
