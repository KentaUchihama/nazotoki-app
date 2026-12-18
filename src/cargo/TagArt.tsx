import { seals, type Seal, type Tag } from './tags.ts'
import { Signal } from './Signal.tsx'

const stamps = {
  S: (
    <>
      <circle r="21.5" />
      <circle r="18" />
    </>
  ),
  A: <path d="M0 -23 23 0 0 23 -23 0Z" />,
  B: <circle r="20.5" />,
  C: <rect x="-19" y="-19" width="38" height="38" rx="1" />,
  D: <path d="M0 -23 23 19 -23 19Z" />,
  F: <path d="M-11 -19H11L22 0 11 19H-11L-22 0Z" />,
  G: <path d="M0 -23 8 -10 23 -7 14 5 15 21 0 15 -15 21 -14 5 -23 -7 -8 -10Z" />,
}
const shapeNames = {
  S: '二重円',
  A: 'ひし形',
  B: '円',
  C: '四角形',
  D: '三角形',
  F: '六角形',
  G: '星形',
  T: 'なし',
}

export function describe(tag: Tag) {
  const mast = tag.yards ? `横桁${tag.yards}本` : '縦帆型'
  return `${mast}、左は${shapeNames[tag.left]}、右は${shapeNames[tag.right]}`
}

// Crop the same imprint at its centre. For matching neighbours, paint it once
// at the joint so the rasterizer cannot leave a hairline between the halves.
export function Joint({ x, before, after }: { x: number; before?: Seal | 'T'; after?: Seal }) {
  function imprint(id: Seal, side: 'left' | 'right' | 'both') {
    const start = side === 'right' ? 0 : -25
    const width = side === 'both' ? 50 : 25
    const small = id === 'D' || id === 'G'
    return (
      <svg
        x={x + start}
        y="98"
        width={width}
        height="50"
        viewBox={`${start} -25 ${width} 50`}
        overflow="hidden"
        className="cargo-seal"
        role={side === 'both' ? 'img' : undefined}
        aria-label={side === 'both' ? `割印、${seals[id]}` : undefined}
        aria-hidden={side !== 'both'}
      >
        <g stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" fill="#fff1ce">
          {stamps[id]}
        </g>
        <text
          x={id === 'D' ? -1 : 0}
          y={id === 'D' ? 13 : 9}
          textAnchor="middle"
          fontSize={small ? 21 : id === 'A' ? 23 : 26}
          fill="currentColor"
        >
          {seals[id]}
        </text>
      </svg>
    )
  }
  if (before && before === after) return imprint(after, 'both')
  return (
    <>
      {before && before !== 'T' && imprint(before, 'left')}
      {after && imprint(after, 'right')}
    </>
  )
}

function SquareMast({ tag, open }: { tag: Tag; open: boolean }) {
  const yards = Array.from({ length: tag.yards }, (_, i) => ({ y: 13 + i * 16.5, span: 25 + i * 3.1 }))
  return (
    <>
      <path d="M8 99 50 5 92 99 M30 99 50 5 70 99" fill="none" stroke="#846b4c" strokeWidth="1.25" />
      <path d="M50 4V104" stroke="#503820" strokeWidth="4" />
      {yards.map(({ y, span }, i) => (
        <g key={y} transform={`translate(50 ${y})`}>
          {open && i < 5 ? (
            <g>
              <path
                d={`M${-span + 3} 1 H${span - 3} Q${span - 5} 7 ${span} 16 Q0 13 ${-span} 16 Q${-span + 4} 9 ${-span + 3} 1`}
                fill="#fffdf1"
                stroke="#8c6944"
                strokeWidth="1.35"
              />
              <Signal symbol={tag.code[i]} x={0} y={8.5} />
            </g>
          ) : (
            !open &&
            i < 5 && (
              <path
                d={`M${-span + 3} 1 Q${-span / 2} 8 0 4 Q${span / 2} 8 ${span - 3} 1Z`}
                fill="#f2dfb4"
                stroke="#866138"
                strokeWidth="1.25"
              />
            )
          )}
          <path
            className="cargo-yard"
            d={`M${-span} 0 H${span}`}
            stroke={open ? '#825228' : '#273d3c'}
            strokeWidth={open ? 2.2 : 3.6}
            strokeLinecap="round"
          />
        </g>
      ))}
    </>
  )
}

function ForeAndAft({ tag, open }: { tag: Tag; open: boolean }) {
  return (
    <>
      <path d="M6 97 26 5 88 99 M26 5 81 9" stroke="#8b7049" strokeWidth="1.25" fill="none" />
      <path d="M26 4V104" stroke="#503820" strokeWidth="4" />
      {open ? (
        <>
          <path d="M28 26 80 8Q77 53 86 95L28 96Z" fill="#fffdf1" stroke="#8c6944" strokeWidth="1.7" />
          <path d="M34 29V91L80 90" stroke="#d2b887" fill="none" strokeWidth="1.5" />
          {Array.from(tag.code, (symbol, i) => (
            <Signal key={i} symbol={symbol} x={55} y={25 + 15.5 * i} />
          ))}
        </>
      ) : (
        <path
          d="M27 26 Q39 37 33 58 L37 88 Q62 84 86 95 H28Z"
          fill="#f2dfb4"
          stroke="#866138"
          strokeWidth="1.8"
        />
      )}
      <path d="M25 26 82 7 M24 96H89" stroke="#273d3c" strokeWidth="3.6" strokeLinecap="round" />
    </>
  )
}

export function TagArt({ tag, open = false }: { tag: Tag; open?: boolean }) {
  const outline =
    tag.left === 'S'
      ? 'M0 72 16 1H100V147H16Z'
      : tag.right === 'T'
        ? 'M0 1H69 Q99 1 99 31V117Q99 147 69 147H0Z'
        : 'M0 1H100V147H0Z'
  return (
    <>
      <path d={outline} fill="#f9eac5" stroke="#977143" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M19 102H81" stroke="#b49965" strokeDasharray="3 3" />
      {tag.mast === 'square' ? (
        <SquareMast tag={tag} open={open} />
      ) : (
        <ForeAndAft tag={tag} open={open} />
      )}
    </>
  )
}
