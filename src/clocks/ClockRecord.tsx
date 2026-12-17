import { memo } from 'react'
import pudding from './pudding.svg'
import spectacles from './spectacles.svg'
import './clocks.css'

const dial = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const
type Position = (typeof dial)[number]
type Cipher = readonly [short: Position, long: Position, mark?: '゛' | '゜']
type Row = {
  clocks: readonly [Cipher, Cipher, Cipher]
  picture?: { src: string; alt: string }
}

// The hands encode independent dial positions, never a time of day.
const rows: Row[] = [
  {
    clocks: [
      [6, 3, '゜'],
      [9, 2],
      [11, 12],
    ],
    picture: { src: pudding, alt: '皿に盛った黄色い洋菓子にカラメルソースがかかっている' },
  },
  {
    clocks: [
      [7, 4],
      [2, 1, '゛'],
      [5, 4],
    ],
    picture: { src: spectacles, alt: '左右のレンズをつないだ枠と耳にかけるつる' },
  },
  {
    clocks: [
      [4, 4, '゛'],
      [11, 12],
      [6, 1, '゜'],
    ],
  },
]

function Clock({ cipher: [short, long, mark] }: { cipher: Cipher }) {
  const symbol = mark === '゜' ? '、右上に小さな丸' : mark === '゛' ? '、右上に斜めの二本線' : ''
  return (
    <svg
      className="cipher-clock"
      viewBox="0 0 108 110"
      role="img"
      aria-label={`短針${short}、長針${long}${symbol}`}
    >
      <g transform="translate(53 57)">
        <circle r="50" cy="1.5" fill="#9e764a" />
        <circle r="50" fill="#e2c58b" stroke="#4c3925" strokeWidth="2" />
        <circle r="46.5" fill="#fffaf0" stroke="#785e3a" strokeWidth="1.4" />
        <g
          fill="#262620"
          fontFamily="Georgia, 'Times New Roman', serif"
          fontWeight="bold"
          fontSize="16.5"
          textAnchor="middle"
        >
          {dial.map((n) => {
            const angle = (n * Math.PI) / 6
            return (
              <text key={n} x={37 * Math.sin(angle)} y={5.5 - 37 * Math.cos(angle)}>
                {n}
              </text>
            )
          })}
        </g>
        {/* The slim pointer sits over a broad shoulder, visible even on the same radial line. */}
        <path
          className="clock-short"
          transform={`rotate(${short * 30})`}
          fill="#123c3f"
          d="M-3 1 L-5.8 -14 L0 -22 L5.8 -14 L3 1Z"
        />
        <path
          className="clock-long"
          transform={`rotate(${long * 30})`}
          fill="#ab361b"
          stroke="#fff7da"
          strokeWidth="1.3"
          paintOrder="stroke"
          d="M-1.9 1 V-21 H-3.4 L0 -28.5 L3.4 -21 H1.9 V1Z"
        />
        <circle r="4.4" fill="#d6a951" stroke="#342e24" strokeWidth="2.1" />
      </g>
      {mark === '゜' && (
        <circle
          className="clock-circle"
          cx="97"
          cy="11"
          r="7.1"
          fill="none"
          stroke="#762b18"
          strokeWidth="4.6"
        />
      )}
      {mark === '゛' && (
        <path
          className="clock-strokes"
          d="M87 8 l6 9 M97 5 l6 9"
          stroke="#762b18"
          strokeWidth="5.4"
          strokeLinecap="round"
        />
      )}
    </svg>
  )
}

export const ClockRecord = memo(function ClockRecord() {
  return (
    <div className="clock-record">
      {rows.map(({ clocks, picture }, i) => (
        <div className="clock-row" key={i}>
          {clocks.map((cipher, j) => (
            <Clock key={j} cipher={cipher} />
          ))}
          <span className="clock-equals">＝</span>
          {picture ? (
            <img src={picture.src} alt={picture.alt} />
          ) : (
            <span className="clock-missing">？？？</span>
          )}
        </div>
      ))}
    </div>
  )
})
