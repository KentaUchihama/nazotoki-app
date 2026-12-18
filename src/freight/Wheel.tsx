import { useLayoutEffect, useRef, type PointerEvent } from 'react'
import { RotateCcw, RotateCw } from 'lucide-react'
import { contacts, mod6, turnWheel, wagons, type FreightDraft, type Side } from './wagons.ts'
import { markName, Print } from './Print.tsx'

type Gesture = {
  pointer: number
  initial: FreightDraft
  angle: number
  travel: number
  steps: number
}

function pointerAngle(e: PointerEvent<SVGSVGElement>) {
  const box = e.currentTarget.getBoundingClientRect()
  const x = e.clientX - box.left - box.width / 2
  const y = e.clientY - box.top - box.height / 2
  if (Math.hypot(x, y) < box.width * 0.11) return null
  return Math.atan2(y, x)
}

export function Wheel({
  draft,
  side,
  onChange,
}: {
  draft: FreightDraft
  side: Side
  onChange?: (next: FreightDraft) => void
}) {
  const gesture = useRef<Gesture | null>(null)
  const rim = useRef<SVGGElement>(null)
  const left = side === 'left'
  const name = left ? '左車輪' : '右車輪'
  const marks = wagons[draft.wagon][side]
  const contact = contacts(draft, draft.progress)[side]
  const last = useRef(contact)

  // Animate just the last detent, including 5 → 0. The SVG always rests at the computed contact.
  useLayoutEffect(() => {
    const delta = mod6(contact - last.current + 3) - 3
    last.current = contact
    if (Math.abs(delta) !== 1 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const turn = rim.current?.animate(
      [{ transform: `rotate(${60 * delta}deg)` }, { transform: 'rotate(0deg)' }],
      { duration: 110, easing: 'ease-out' },
    )
    return () => turn?.cancel()
  }, [contact])

  function start(e: PointerEvent<SVGSVGElement>) {
    if (!onChange || !e.isPrimary || e.button !== 0) return
    const angle = pointerAngle(e)
    if (angle === null) return
    e.currentTarget.setPointerCapture(e.pointerId)
    gesture.current = { pointer: e.pointerId, initial: draft, angle, travel: 0, steps: 0 }
  }
  function rotate(e: PointerEvent<SVGSVGElement>) {
    const g = gesture.current
    if (!g || g.pointer !== e.pointerId || !onChange) return
    const angle = pointerAngle(e)
    if (angle === null) return
    const delta = angle - g.angle
    g.angle = angle
    // Unwrap the ±π boundary so the hand can pass it in either direction.
    g.travel += Math.atan2(Math.sin(delta), Math.cos(delta))
    const steps = Math.round(g.travel / (Math.PI / 3))
    if (g.steps === steps) return
    g.steps = steps
    onChange(turnWheel(g.initial, side, steps))
  }

  return (
    <section className="freight-wheel" aria-label={name}>
      <svg
        viewBox="-76 -76 152 152"
        role="img"
        aria-label={`${name}の接地点は${markName[marks[contact]]}。接地点から時計回りに${marks.map((_, i) => markName[marks[mod6(contact + i)]]).join('、')}`}
        onPointerDown={start}
        onPointerMove={rotate}
        onPointerUp={rotate}
        onLostPointerCapture={() => {
          gesture.current = null
        }}
        onContextMenu={(e) => e.preventDefault()}
      >
        <circle r="67" cy="2" fill="#512a133b" />
        <circle r="66" fill="#183c3b" stroke="#553920" strokeWidth="2" />
        <circle r="63" fill="none" stroke="#d7b370" strokeWidth="1.5" />
        <circle r="32" fill="#e7ce97" stroke="#b99860" strokeWidth="2" />
        <g ref={rim}>
          {marks.map((mark, index) => {
            const angle = 60 * (index - contact)
            return (
              <g key={index} transform={`rotate(${angle})`}>
                <path d="M-5 8 -3 35H3L5 8" fill="#173f40" stroke="#73512e" />
                <path d="M0 16V32" stroke="#bb9650" strokeWidth="1.4" />
                <circle cx="24" cy="42" r="2.5" fill="#d9b86f" stroke="#79573b" />
                <circle cy="49" r="14.4" fill="#fff4d4" stroke="#bd9456" strokeWidth="1.9" />
                <g
                  transform={`translate(0 49) rotate(${-angle}) translate(0 ${left ? 5.4 : -5.4}) scale(1.08)`}
                >
                  <Print mark={mark} lower={!left} />
                </g>
              </g>
            )
          })}
        </g>
        <circle r="15" fill="#153a39" stroke="#815c31" strokeWidth="2" />
        <circle r="12" fill="none" stroke="#eac77d" />
        <path d="M-8 0 -4-7H4L8 0 4 7H-4Z" fill="#ce9c52" stroke="#ffe8a8" />
        <circle r="4" fill="#734626" />
        <path d="M-9 75 0 63 9 75Z" fill="#982e19" stroke="#fff4cd" strokeWidth="1.7" />
      </svg>
      <div>
        {onChange && (
          <button
            type="button"
            aria-label={name + 'を反時計回りに回す'}
            onClick={() => onChange(turnWheel(draft, side, -1))}
          >
            <RotateCcw size={22} />
          </button>
        )}
        <strong>{name}</strong>
        {onChange && (
          <button
            type="button"
            aria-label={name + 'を時計回りに回す'}
            onClick={() => onChange(turnWheel(draft, side, 1))}
          >
            <RotateCw size={22} />
          </button>
        )}
      </div>
    </section>
  )
}
