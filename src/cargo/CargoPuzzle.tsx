import { useState } from 'react'
import { Maximize2, Minimize2, RotateCcw, Undo2 } from 'lucide-react'
import { Joint, TagArt, describe } from './TagArt.tsx'
import { placeTag, removeTags, tagById, toggleSail, tray, type CargoDraft } from './tags.ts'
import './cargo.css'

type Props = { draft: CargoDraft; onChange?: (next: CargoDraft) => void }

function Ship({ draft, onChange }: Props) {
  const placed = draft.placed.map((t) => tagById.get(t.id)!)
  return (
    <svg className="cargo-ship" viewBox="0 0 480 222" role="group" aria-label="船の台紙">
      <g aria-hidden="true">
        <path d="M0 184Q90 180 200 184T480 184V222H0Z" fill="#6c9895" />
        <path d="M0 207Q36 201 102 209T220 209T360 208T480 207V222H0Z" fill="#386460" />
        <path
          d="M6 133 64 166M8 133 43 120M443 153 459 125"
          stroke="#5f4227"
          strokeWidth="3"
          fill="none"
        />
        <path
          d="M10 148 Q47 157 138 157 H388 Q440 157 469 150 Q463 186 425 199 H70 Q41 195 10 148Z"
          fill="#153c42"
          stroke="#392e20"
          strokeWidth="2"
        />
        <path
          d="M19 156Q57 163 140 163H388Q434 163 465 156L462 165Q410 171 355 170H129Q80 170 25 164Z"
          fill="#f4e7c8"
        />
        <path d="M49 188Q210 195 446 188L426 200H72Z" fill="#913e2a" />
        <path d="M32 170Q240 181 457 170" stroke="#dcaf66" strokeWidth="2" fill="none" />
        <path
          d="M70 180H423"
          stroke="#ddc494"
          strokeDasharray=".1 15"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <g fill="none" stroke="#e9ecd6" strokeWidth="2.1" strokeLinecap="round">
          <path d="M8 194q12-5 32 0t35 1M45 201q22-4 42 0t52-1M404 200q16-4 29 0t38-2M133 208q26-3 55 0t81-2M315 205q10-3 55 1M383 212q26 3 49-2" />
        </g>
      </g>
      <g transform="translate(40 9)">
        {[0, 1, 2, 3].map((index) => {
          const tag = placed[index]
          const open = draft.placed[index]?.open
          if (!tag)
            return (
              <rect
                key={index}
                className="cargo-slot"
                x={index * 100 + 2}
                y="1"
                width="96"
                height="146"
                rx="4"
                strokeDasharray="6 4"
              />
            )
          const toggle = () => onChange?.(toggleSail(draft, index))
          return (
            <g
              key={index}
              transform={`translate(${index * 100} 0)`}
              className="cargo-placed"
              role={onChange ? 'button' : 'img'}
              aria-pressed={onChange ? open : undefined}
              aria-label={`マスト${index + 1}、${describe(tag)}${open ? '、' + Array.from(tag.code, (c) => (c === '.' ? '丸' : '長い線')).join('、') : ''}`}
              tabIndex={onChange ? 0 : undefined}
              onClick={toggle}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  toggle()
                }
              }}
            >
              <g pointerEvents="none">
                <TagArt tag={tag} open={open} />
              </g>
              <rect width="100" height="104" fill="transparent" />
            </g>
          )
        })}
        <g pointerEvents="none">
          <Joint x={0} before="S" after={placed[0]?.left} />
          {placed.map((tag, i) => (
            <Joint key={i} x={100 * (i + 1)} before={tag.right} after={placed[i + 1]?.left} />
          ))}
        </g>
      </g>
    </svg>
  )
}

export function CargoPuzzle({ draft, onChange }: Props) {
  const [zoom, setZoom] = useState(false)
  const count = draft.placed.length
  return (
    <section className="cargo-work" data-zoom={zoom} aria-label="荷札の復元">
      <div className="cargo-top">
        <div className="cargo-view" tabIndex={zoom ? 0 : undefined}>
          <Ship draft={draft} onChange={onChange} />
        </div>
        <div className="cargo-tools">
          {onChange && (
            <>
              <button type="button" disabled={!count} onClick={() => onChange(removeTags(draft))}>
                <Undo2 />
                1枚戻す
              </button>
              <button type="button" disabled={!count} onClick={() => onChange(removeTags(draft, true))}>
                <RotateCcw />
                並べ直す
              </button>
            </>
          )}
          <button type="button" aria-pressed={zoom} onClick={() => setZoom(!zoom)}>
            {zoom ? <Minimize2 /> : <Maximize2 />}
            {zoom ? '縮小' : '拡大'}
          </button>
        </div>
      </div>
      <div className="cargo-tray" role="group" aria-label="荷札置き場">
        {tray.map((id) => {
          const tag = tagById.get(id)!
          const used = draft.placed.some((t) => t.id === id)
          return (
            <button
              key={id}
              type="button"
              disabled={used || count === 4 || !onChange}
              aria-label={`荷札、${describe(tag)}${used ? '、配置済み' : ''}`}
              className="cargo-tag"
              data-used={used}
              onClick={() => onChange?.(placeTag(draft, id))}
            >
              {used ? (
                <span>配置済み</span>
              ) : (
                <svg viewBox="-3 -2 106 152" aria-hidden="true">
                  <TagArt tag={tag} />
                  <Joint x={0} after={tag.left} />
                  <Joint x={100} before={tag.right} />
                </svg>
              )}
            </button>
          )
        })}
      </div>
    </section>
  )
}
