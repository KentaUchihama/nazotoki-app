import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react'
import {
  Anchor,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  FileText,
  History,
  KeyRound,
  Lightbulb,
  Mail,
  Maximize2,
  Map as MapIcon,
  MapPin,
  Newspaper,
  SkipForward,
  X,
} from 'lucide-react'
import { DocumentViewer, templates } from './documents/DocumentViewer.tsx'
import type { State, Command, Line } from './game.ts'
import { chapters, type Puzzle } from './story.ts'
import {
  destinationMaps,
  googleMapsUrl,
  material,
  people,
  places,
  type Doc,
  type Place,
} from './materials.ts'
import { Postmark } from './Ornament.tsx'
import { createReader } from './readings.ts'
import { demoSerial } from './serial.ts'
import type { RailwayDraft } from './q01.ts'
import { Railway } from './Railway.tsx'
import type { DockDraft } from './q02.ts'
import { DockDrawing, DockPuzzle } from './DockPuzzle.tsx'
import { ClockRecord } from './clocks/ClockRecord.tsx'
import { CargoPuzzle } from './cargo/CargoPuzzle.tsx'
import { initialCargo, type CargoDraft } from './cargo/tags.ts'
import { FreightPuzzle } from './freight/FreightPuzzle.tsx'
import { initialFreight, type FreightDraft } from './freight/wagons.ts'

export function createRuby() {
  const read = createReader()
  return (text: string) =>
    read(text).map((part, i) =>
      part.reading ? (
        <ruby key={i}>
          {part.text}
          <rt>{part.reading}</rt>
        </ruby>
      ) : (
        part.text
      ),
    )
}

export function Sheet({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div className="sheet">
        <header>
          <h2>{title}</h2>
          <button className="icon" aria-label="閉じる" onClick={close}>
            <X />
          </button>
        </header>
        <div className="inside">{children}</div>
      </div>
    </dialog>
  )
}

export function Face({ who }: { who: keyof typeof people }) {
  return <span aria-hidden="true" className={'face ' + who} />
}

const icons = { letter: Mail, press: Newspaper, record: FileText, map: MapIcon }
export function FileCard({
  id,
  open,
  changed = false,
}: {
  id: Doc
  open: (id: Doc) => void
  changed?: boolean
}) {
  const d = material(id)
  const Icon = icons[d.style]
  return (
    <button className={'file-card ' + (changed ? 'rewrite' : '')} onClick={() => open(id)}>
      <span className="file-icon">
        <Icon />
      </span>
      <span>
        <small>{d.version ?? d.label}</small>
        <strong>{d.title}</strong>
        {id === 'cipherLetter' && <small>数字と通信符号の対応表</small>}
      </span>
      <ChevronRight size={18} />
    </button>
  )
}

export function Paper({ id, done }: { id: Doc; done?: () => void }) {
  const d = material(id)
  const ruby = createRuby()
  // Keep the author's full reading together even if the title mentions only their given name.
  const author = d.from && ruby(people[d.from])
  const label = ruby(d.label)
  const title = ruby(d.title)
  const Template = templates[d.template]
  const drawing = id === 'drawing' && <DockDrawing />
  return (
    <DocumentViewer>
      <article className={'folio folio-' + d.template} data-document={id} aria-label={d.title}>
        <Template id={id} doc={d} title={title} label={label} ruby={ruby} drawing={drawing} />
      </article>
      {d.from && (
        <footer className="document-caption">
          <Face who={d.from} />
          <span>{author}</span>
        </footer>
      )}
      {done && (
        <button className="primary" onClick={done}>
          {id === 'last' ? '手紙を閉じる' : '読んで先へ進む'}
          <ArrowRight />
        </button>
      )}
    </DocumentViewer>
  )
}

export function Thread({
  lines,
  open,
  showMap,
  review,
  initial,
}: {
  initial?: boolean
  lines: Line[]
  open: (doc: Doc) => void
  showMap: (place: Place) => void
  review: (p: Puzzle) => void
}) {
  const ruby = createRuby()
  function renderLine(line: Line) {
    switch (line.type) {
      case 'chapter': {
        const [no, name, date] = chapters[line.chapter]
        return (
          <div className="heading">
            <small>大正二年{date}</small>
            <h2>
              {no}　{ruby(name)}
            </h2>
            <div className="orn">✦</div>
          </div>
        )
      }
      case 'narration':
        return <p className="narration">{ruby(line.text)}</p>
      case 'message':
        return (
          <div className={'row ' + (line.speaker === 'me' ? 'mine' : '')}>
            {line.speaker !== 'me' && <Face who={line.speaker} />}
            <div>
              <strong>{ruby(people[line.speaker])}</strong>
              <p>{ruby(line.text)}</p>
            </div>
          </div>
        )
      case 'historyChange':
      case 'document':
        if (initial && line.doc === 'first')
          return (
            <button className="envelope" aria-label="航太郎からの手紙" onClick={() => open('first')}>
              <div className="fold" />
              <Postmark />
              <span className="wax">
                <Anchor size={26} />
              </span>
              <strong>三崎 航太郎</strong>
            </button>
          )
        return <FileCard id={line.doc} changed={line.type === 'historyChange'} open={open} />
      case 'visit':
        return (
          <button className="visited" onClick={() => showMap(line.place)} aria-haspopup="dialog">
            <MapPin size={15} />
            <span>{ruby(places[line.place][1])} に到着</span>
            <span className="visit-map">地図</span>
            <ChevronRight />
          </button>
        )
      case 'result':
        return (
          <button className="result" onClick={() => review(line.puzzle)}>
            {line.result === 'solved' ? <Check /> : <SkipForward />}
            {line.puzzle.id}　{line.result === 'solved' ? '正解　' + line.puzzle.answer : 'スキップ'}
            <ChevronRight />
          </button>
        )
    }
  }
  return lines.map((line, i) => <Fragment key={i}>{renderLine(line)}</Fragment>)
}

export function MapHistory({
  locations,
  pending,
  showMap,
}: {
  locations: Place[]
  pending: boolean
  showMap: (place: Place) => void
}) {
  const latest = locations.at(-1)
  if (!latest) return null
  const previous = locations.slice(0, -1).reverse()
  const ruby = createRuby()
  return (
    <section className="map-history" aria-label="目的地の地図">
      <button className="latest-map" onClick={() => showMap(latest)} aria-haspopup="dialog">
        <span className="file-icon">
          <MapIcon />
        </span>
        <span>
          <small>{pending ? '次の目的地' : '直近の調査地点'}</small>
          <strong>{ruby(places[latest][1])}</strong>
          <span className="map-caption">地図を見る</span>
        </span>
        <ChevronRight size={18} />
      </button>
      {previous.length > 0 && (
        <details>
          <summary>
            <History />
            過去の地図　{previous.length} 件
            <ChevronDown size={18} />
          </summary>
          {previous.map((place) => (
            <button key={place} onClick={() => showMap(place)} aria-haspopup="dialog">
              <MapPin size={18} />
              <span>
                <small>{ruby(places[place][0])}</small>
                {ruby(places[place][1])}
              </span>
              <ChevronRight size={17} />
            </button>
          ))}
        </details>
      )}
    </section>
  )
}

export function Destination({ place, arrive }: { place: Place; arrive?: () => void }) {
  const [area, spot, guide] = places[place]
  const { label } = destinationMaps[place]
  const ruby = createRuby()
  return (
    <>
      <article className="paper ticket">
        <small>
          <MapPin size={16} />
          <span>{ruby(area)}</span>
        </small>
        <h2>{ruby(spot)}</h2>
        <p>{ruby(guide)}</p>
        <figure className="local-map">
          <a className="map-link" href={googleMapsUrl(place)} target="_blank" rel="noopener noreferrer">
            <img
              src={`${import.meta.env.BASE_URL}maps/${place}.svg`}
              width="380"
              height="216"
              alt={`周辺図の目印は${label}です。`}
            />
            <span>
              <MapIcon size={19} />
              Google マップで開く
              <ExternalLink size={16} />
            </span>
          </a>
          <figcaption>
            <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">
              © OpenStreetMap contributors
            </a>
          </figcaption>
        </figure>
      </article>
      <p className="note">
        {arrive && '試作版は現地にいなくても進めます。'}安全な場所で立ち止まって操作してください。
      </p>
      {arrive && (
        <button className="primary" onClick={arrive}>
          <Check />
          到着しました
        </button>
      )}
    </>
  )
}

function ClockNotebook() {
  const [expanded, setExpanded] = useState(false)
  const title = material('notes').title
  return (
    <section className="clock-notebook">
      <div className="clock-heading">
        <h3>{title}</h3>
        <button type="button" aria-haspopup="dialog" onClick={() => setExpanded(true)}>
          <Maximize2 size={15} aria-hidden="true" />
          時計を拡大
        </button>
      </div>
      <ClockRecord />
      {expanded && (
        <Sheet title={title} close={() => setExpanded(false)}>
          <div className="clock-zoom" tabIndex={0} role="region" aria-label="時計の拡大図">
            <ClockRecord />
          </div>
        </Sheet>
      )}
    </section>
  )
}

const puzzleStyles: Partial<Record<string, string>> = {
  Q01: 'railway',
  Q02: 'dock',
  Q03: 'clock',
  Q04: 'cargo',
  Q05: 'freight',
}

export function Question({
  p,
  state,
  onRailwayChange,
  onDockChange,
  onCargoChange,
  onFreightChange,
  showDoc,
  getHint,
  submit,
}: {
  p: Puzzle
  state: State
  onRailwayChange?: (draft: RailwayDraft) => void
  onDockChange?: (draft: DockDraft) => void
  onCargoChange?: (draft: CargoDraft) => void
  onFreightChange?: (draft: FreightDraft) => void
  showDoc?: (doc: Doc) => void
  getHint: () => void
  submit: (command: Command) => boolean
}) {
  const [text, setText] = useState('')
  const [error, setError] = useState(false)
  const [show, setShow] = useState(false)
  const composing = useRef(false)
  const ruby = createRuby()
  const result = state.results[p.id]
  const count = state.hints[p.id] || 0
  const variant = puzzleStyles[p.id]
  const isRailway = variant === 'railway'
  const railway = isRailway ? state.q01 : undefined
  const isDock = variant === 'dock'
  const dock = isDock ? state.q02 : undefined
  const cargo = variant === 'cargo' ? (state.q04 ?? initialCargo()) : undefined
  const freight = variant === 'freight' ? (state.q05 ?? initialFreight()) : undefined
  const answer = railway?.keyword ?? dock?.keyword ?? cargo?.keyword ?? freight?.keyword ?? text
  function updateFreight(next: FreightDraft) {
    setError(false)
    onFreightChange?.(next)
  }
  function updateCargo(next: CargoDraft) {
    setError(false)
    onCargoChange?.(next)
  }
  function updateDock(next: DockDraft) {
    setError(false)
    onDockChange?.(next)
  }
  function updateRailway(next: RailwayDraft) {
    setError(false)
    onRailwayChange?.(next)
  }
  return (
    <div className={variant ? `question ${variant}-question` : 'question'}>
      <article className="paper brief">
        <small>
          {p.id}　／　{ruby(places[p.place][1])}
        </small>
        {p.title ? (
          <>
            <h3>{p.title}</h3>
            <p className="puzzle-prompt">{ruby(p.prompt)}</p>
          </>
        ) : (
          <h3 aria-live={isDock ? 'polite' : undefined}>
            {ruby(dock?.phase === 'yacht' && p.secondPrompt ? p.secondPrompt : p.prompt)}
          </h3>
        )}
        {!variant && (
          <div className="prototype">
            <strong>仮問題・進行テスト用</strong>
            <br />
            操作案　{ruby(p.gimmick)}
          </div>
        )}
        {result === 'solved' ? (
          <>
            <strong>正解　{p.answer}</strong>
            <p>{ruby(p.discovery)}</p>
          </>
        ) : result === 'skipped' ? (
          <strong>スキップ済み</strong>
        ) : variant ? null : show ? (
          <div>
            解答　<b className="code">{p.answer}</b>
          </div>
        ) : (
          <button className="link" onClick={() => setShow(true)}>
            試作用に解答を表示
          </button>
        )}
      </article>
      {railway && <Railway draft={railway} onChange={result ? undefined : updateRailway} />}
      {dock && <DockPuzzle key={dock.phase} draft={dock} onChange={result ? undefined : updateDock} />}
      {variant === 'clock' && <ClockNotebook />}
      {cargo && <CargoPuzzle draft={cargo} onChange={result ? undefined : updateCargo} />}
      {freight && (
        <FreightPuzzle draft={freight} onChange={result ? undefined : updateFreight} showDoc={showDoc} />
      )}
      {!result && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (variant && composing.current) return
            const accepted = submit({ type: 'answer', text: answer })
            if (accepted && dock) e.currentTarget.querySelector('input')?.blur()
            setError(!accepted)
          }}
        >
          <label htmlFor="answer">
            {cargo ? '貨物番号（4桁）' : railway ? '最終キーワード' : 'キーワード'}
          </label>
          <div className="input">
            <input
              id="answer"
              inputMode={cargo ? 'numeric' : undefined}
              autoComplete="off"
              autoCapitalize="none"
              placeholder="ここに入力"
              maxLength={variant ? 32 : undefined}
              onCompositionStart={() => {
                composing.current = true
              }}
              onCompositionEnd={() => {
                composing.current = false
              }}
              value={answer}
              onChange={(e) => {
                if (railway) updateRailway({ ...railway, keyword: e.target.value })
                else if (dock) updateDock({ ...dock, keyword: e.target.value })
                else if (cargo) updateCargo({ ...cargo, keyword: e.target.value })
                else if (freight) updateFreight({ ...freight, keyword: e.target.value })
                else setText(e.target.value)
                setError(false)
              }}
            />
            <button className="primary" disabled={!answer.trim()}>
              回答する
            </button>
          </div>
          {error && (
            <p role="alert">
              {cargo
                ? 'もう一度、貨物番号を確認しよう。'
                : variant
                  ? 'もう一度、キーワードを確認しよう。'
                  : '答えが違うようです。もう一度試してみよう。'}
            </p>
          )}
        </form>
      )}
      {p.hints.slice(0, count).map((h, i) => (
        <p key={h} className="hint">
          ヒント {i + 1}　{ruby(h)}
        </p>
      ))}
      {!result && (
        <div className="tools">
          {count < p.hints.length && (
            <button onClick={getHint}>
              <Lightbulb />
              {count ? '次のヒント' : 'ヒント'}
            </button>
          )}
          <button onClick={() => submit({ type: 'skip' })}>
            <SkipForward />
            試作スキップ
          </button>
        </div>
      )}
    </div>
  )
}

export function Guide({ showSerial = false }: { showSerial?: boolean }) {
  return (
    <div className="guide">
      {showSerial && (
        <>
          <h3>
            <KeyRound /> 試作版のログイン
          </h3>
          <p>
            共通の試用番号は <b className="code">{demoSerial}</b> です。ハイフンは省略できます。
          </p>
        </>
      )}
      <h3>
        <Mail /> 百年前の記者と、事件を追う
      </h3>
      <p>
        18歳以上を対象にした街歩き謎解きです。一通の手紙を開くと、横浜を舞台にした調査が始まります。短い会話は一通ずつ自動で届きます。「タップで続きを読む」が出たら、自分のペースで次の一通を開いてください。上にスクロールして読み返す間は受信が止まります。
      </p>
      <h3>
        <MapPin /> 街を歩くときは
      </h3>
      <p>
        出発点は桜木町駅です。調査手帳や通信の到着記録から、目的地の地図を見返せます。安全な場所で立ち止まって操作し、通行規制や現地の案内を優先してください。
      </p>
      <h3>
        <History /> 体験版の進め方
      </h3>
      <p>
        「謎解き」タブに赤い印が付いたら、答えをひらがな・カタカナ・漢字で入力してください。正解すると、分かったことが通信に届きます。
      </p>
      <p>
        Q01は碑文の言葉を埋め、線路の各段を指で動かします。小問の番号を選んで上下左右のボタンでも動かせます。Q02は青いシールを動かし、向きを変えて図面の輪郭に合わせます。Q03は時計と挿絵を見比べて暗号を解きます。Q04は荷札をタップして順番に並べます。Q05は車輪を指か矢印で回し、貨車を左右にドラッグします。移動距離のスライダーでも動かせます。どの問題も答えが分かったらすぐに入力できます。Q06以降の操作は試作中で、「試作用に解答を表示」で答えを確認できます。「試作スキップ」で進むと正解にはなりません。GPSは使いません。
      </p>
      <p>
        章の終わりに「次の章へ」を押すと、次の通信が始まります。調査手帳で過去の問題と章ごとの通信を、資料で受け取った手紙や記録を見返せます。同じ端末・ブラウザに進行が自動保存されます。
      </p>
      <p className="note">
        本作は史実を背景にしたフィクションです。人物・事件・資料は架空で、現地の経路と所要時間は検証前です。
      </p>
    </div>
  )
}
