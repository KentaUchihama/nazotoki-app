import { signals } from './tags.ts'
import { signalCaption } from '../materials.ts'

// Both the letter and the sails use these exact shapes, without font-dependent glyphs.
export function Signal({ symbol, x, y }: { symbol: string; x: number; y: number }) {
  return (
    <g className="cargo-signal" transform={`translate(${x} ${y})`} fill="#173840">
      {symbol === '.' ? <circle r="4.9" /> : <rect x="-12" y="-2.9" width="24" height="5.8" rx="2.9" />}
    </g>
  )
}

export function SignalTable() {
  return (
    <table className="signal-table">
      <caption>{signalCaption}</caption>
      <thead>
        <tr>
          <th scope="col">数字</th>
          <th scope="col">符号</th>
        </tr>
      </thead>
      <tbody>
        {signals.map((code, digit) => (
          <tr key={code}>
            <th scope="row">{digit}</th>
            <td>
              <svg
                viewBox="0 0 160 20"
                role="img"
                aria-label={Array.from(code, (c) => (c === '.' ? '丸' : '長い線')).join('、')}
              >
                {Array.from(code, (symbol, i) => (
                  <Signal key={i} symbol={symbol} x={16 + 32 * i} y={10} />
                ))}
              </svg>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
