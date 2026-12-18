import { markName, Print } from '../freight/Print.tsx'
import { recordedAt, wagonIds, wagons } from '../freight/wagons.ts'
import type { TemplateProps } from './DocumentViewer.tsx'

function FreightLine() {
  return (
    <svg
      className="freight-line"
      viewBox="0 0 360 66"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      {/* Dry dock and steamer */}
      <path d="M3 46v9h80v-9M9 35h62l-9 13H18ZM18 35V24h33v11M33 24V11h8v13M32 13h10M22 29h25M58 34V6m-12 4h19M50 18l8-12 11 24M6 17l18 6" />
      {/* Railway over the water */}
      <path d="M82 39h195m-192-4h189M112 35l22-26h92l22 26M118 35l16-20h92l16 20M134 15v20l23-20v20l23-20v20l23-20v20l23-20v20M118 40v10h-8V40m140 0v10h-8V40" />
      <path
        d="M80 55q6-5 12 0t12 0t12 0t12 0t12 0t12 0t12 0t12 0t12 0t12 0t12 0t12 0t12 0t12 0t12 0t12 0M92 61h32m15 0h50m14 0h11m19 0h29"
        opacity=".65"
      />
      {/* Wharf, derrick and warehouses */}
      <path d="M277 49h80m-74 1v6m62-6v6M297 49V6l13 43m-10 0V9M297 6l-24 9 24 26m0-5-24-21v15l-2 2 3 1M311 49V32l13-8 14 8v17m-13-25h18l13 8v17m-17-17h17m-36 17V37h9v12m15-11h7" />
      <path d="M83 21h19m-5-5 6 5-6 5m157-5h13m-5-5 6 5-6 5" />
    </svg>
  )
}

function ReadingSketch() {
  return (
    <svg
      className="freight-sketch"
      viewBox="0 0 300 88"
      role="img"
      aria-label="丸・四角・ひし形の上下の印と、字へ向かう矢印"
    >
      {(['CIRCLE', 'SQUARE', 'DIAMOND'] as const).map((mark, i) => (
        <g key={mark} transform={`translate(${54 + i * 96} 14)`}>
          <g transform="translate(-20 5)">
            <Print mark={mark} />
          </g>
          <g transform="translate(20 -5)">
            <Print mark={mark} lower />
          </g>
          <path d="M-5 0H5M0-5V5M-20 10l9 9m22 0 9-9" stroke="currentColor" fill="none" />
          <g transform="translate(0 24)">
            <Print mark={mark} />
            <Print mark={mark} lower />
          </g>
          <path d={`M0 39l${(1 - i) * 77} ${i === 1 ? 7 : 18}`} stroke="currentColor" />
          <path
            d="M-5-3 1 0-5 3Z"
            fill="currentColor"
            transform={`translate(${(1 - i) * 77} ${i === 1 ? 46 : 57}) rotate(${[13, 90, 167][i]})`}
          />
        </g>
      ))}
      <text x="150" y="82" textAnchor="middle" fontSize="22" fill="currentColor">
        字
      </text>
    </svg>
  )
}

export function RouteTemplate({ doc, label, ruby }: TemplateProps) {
  return (
    <>
      <h2>貨物運搬之略圖</h2>
      <div className="draft-label">{label}</div>
      <div className="draft-drawing" tabIndex={0} role="region" aria-label={doc.title}>
        <div className="freight-record">
          <FreightLine />
          <div className="freight-ports">
            <span>{ruby('船渠')}</span>
            <span>{ruby('新港埠頭')}</span>
          </div>
          <table>
            <tbody>
              <tr>
                <th scope="row">貨車</th>
                {wagonIds.map((id) => (
                  <th scope="col" key={id}>
                    {id}
                  </th>
                ))}
              </tr>
              <tr>
                <th scope="row">貨物番号</th>
                {wagonIds.map((id) => (
                  <td key={id}>{wagons[id].cargo}</td>
                ))}
              </tr>
            </tbody>
          </table>
          <h3>車輪痕跡控</h3>
          {wagonIds.map((id) => (
            <div key={id} className="freight-rubbings" role="group" aria-label={`貨車${id}`}>
              <b>{id}</b>
              {recordedAt.map((number) => {
                const marks = wagons[id].traces[number]
                return (
                  <div key={number} className="freight-rubbing">
                    <span>{number}本目</span>
                    <svg
                      viewBox="-32 -10 64 20"
                      role="img"
                      aria-label={marks.map((m) => markName[m]).join('、')}
                    >
                      {marks.map((mark, i) => (
                        <g key={i} transform={`translate(${(2 * i + 1 - marks.length) * 14} 6) scale(1.15)`}>
                          <Print mark={mark} />
                        </g>
                      ))}
                    </svg>
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </div>
      <p className="transcript">{ruby(doc.body)}</p>
      <ReadingSketch />
    </>
  )
}
