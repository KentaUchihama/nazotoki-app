import { useLayoutEffect, useRef, useState } from 'react'

type Motion = 'wheel' | 'travel' | 'slider'

// Only the initial wheel settings wrap. A run of six sleepers must show a full turn.
export function motionTarget(previous: number, next: number, kind: Motion) {
  if (kind !== 'wheel') return next
  return next + 6 * Math.round((previous - next) / 6)
}

function durationMs(distance: number, kind: Motion) {
  if (kind === 'slider') return 135
  if (kind === 'wheel') return Math.min(440, 140 + 180 * distance)
  return 130 + 88 * distance
}

export function motionPosition(from: number, to: number, elapsed: number, kind: Motion) {
  const distance = Math.abs(to - from)
  const t = Math.max(0, elapsed / durationMs(distance, kind))
  if (t >= 1) return to
  // Long runs accelerate and decelerate. Individual turns ease into the next notch.
  const fraction = kind === 'travel' && distance > 2 ? t * t * (3 - 2 * t) : 1 - (1 - t) ** 2
  return from + (to - from) * fraction
}

// Interpolate only what is drawn. The game always stores the snapped position immediately.
export function useMotion(target: number, kind: Motion, dragging: number | null) {
  const [position, setPosition] = useState(target)
  const current = useRef(target)
  const goal = useRef(target)

  useLayoutEffect(() => {
    const from = current.current
    const to = dragging ?? motionTarget(goal.current, target, kind)
    goal.current = to
    function draw(value: number) {
      current.current = value
      setPosition(value)
    }
    if (dragging !== null || from === to || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      draw(to)
      return
    }

    const start = performance.now()
    let frame = requestAnimationFrame(tick)
    function tick(now: number) {
      const value = motionPosition(from, to, now - start, kind)
      draw(value)
      if (value !== to) frame = requestAnimationFrame(tick)
    }
    return () => cancelAnimationFrame(frame)
  }, [target, kind, dragging])

  return position
}
