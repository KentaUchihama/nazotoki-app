import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Clock3,
  Files,
  Home,
  KeyRound,
  LogOut,
  Mail,
  MailOpen,
  MapPin,
  MessageCircle,
  NotebookPen,
  RotateCcw,
  Search,
  Send,
  Settings,
  UsersRound,
} from 'lucide-react'
import { chapters, type Puzzle } from './story.ts'
import { hasSession, rememberSession, serialError } from './serial.ts'
import { places, type Doc, type Place } from './materials.ts'
import {
  advance,
  current,
  deliveryFor,
  hint,
  historyOf,
  restore,
  reveal,
  saveKey,
  start,
  type Command,
  type State,
} from './game.ts'
import { Wings } from './Ornament.tsx'
import {
  createRuby,
  Destination,
  FileCard,
  Guide,
  MapHistory,
  Paper,
  Question,
  Sheet,
  Thread,
} from './Cards.tsx'
import '@fontsource/shippori-mincho/800.css'
import './style.css'

type Tab = 'chat' | 'puzzle' | 'book' | 'files'
type Panel =
  'guide' | 'settings' | 'reset' | 'destination' | { doc: Doc } | { puzzle: Puzzle } | { map: Place }
const tabs = [
  ['chat', '通信', MessageCircle],
  ['puzzle', '謎解き', Search],
  ['book', '調査手帳', NotebookPen],
  ['files', '資料', Files],
] as const

function readSave(): { state: State | null; warning: string } {
  try {
    const raw = localStorage.getItem(saveKey)
    if (raw) {
      try {
        return { state: restore(raw), warning: '' }
      } catch {
        return { state: null, warning: '保存記録が読み取れません。新しく始めると上書きされます。' }
      }
    }
    return { state: null, warning: '' }
  } catch {
    return { state: null, warning: '端末の保存記録にアクセスできません。' }
  }
}

function atBottom(feed: HTMLDivElement) {
  return feed.scrollHeight - feed.clientHeight - feed.scrollTop <= 2
}

function SerialLogin({ onLogin }: { onLogin: () => void }) {
  const [error, setError] = useState('')
  const input = useRef<HTMLInputElement>(null)
  return (
    <form
      className="serial"
      onSubmit={(event) => {
        event.preventDefault()
        const field = input.current!
        const message = serialError(field.value)
        if (message) {
          setError(message)
          field.focus()
          field.select()
          return
        }
        onLogin()
      }}
    >
      <label htmlFor="serial">
        <KeyRound size={18} /> シリアル番号
        <span>数字8桁</span>
      </label>
      <input
        id="serial"
        ref={input}
        inputMode="numeric"
        autoComplete="off"
        enterKeyHint="go"
        placeholder="0000-0000"
        aria-invalid={!!error}
        aria-describedby="serial-note"
        onChange={() => setError('')}
      />
      <div id="serial-note" aria-live="polite">
        {error ? <strong>{error}</strong> : '試用番号は「遊び方」で確認できます。'}
      </div>
      <button type="submit" className="primary start">
        <Mail /> ログイン <ChevronRight />
      </button>
    </form>
  )
}

function App() {
  const [loggedIn, setLoggedIn] = useState(hasSession)
  function changeSession(value: boolean) {
    rememberSession(value)
    setLoggedIn(value)
  }
  return (
    <>
      <div className="backdrop" />
      {loggedIn ? (
        <Game logout={() => changeSession(false)} />
      ) : (
        <Title>
          <SerialLogin onLogin={() => changeSession(true)} />
        </Title>
      )}
    </>
  )
}

function Title({ settings, children }: { settings?: React.ReactNode; children: React.ReactNode }) {
  const [guide, showGuide] = useState(false)
  return (
    <>
      <main className={settings ? 'title' : 'title login'}>
        <header>
          <div className="edition">
            試作版 <span>Ver. 0.2</span>
          </div>
          <div className="utilities">
            <button onClick={() => showGuide(true)}>
              <BookOpen size={18} />
              遊び方
            </button>
            {settings}
          </div>
        </header>
        <div className="identity">
          <Wings />
          <div className="genre">街歩き謎解き</div>
          <h1>横濱時空通信</h1>
          <div className="subtitle">
            <span>1913</span>年からの手紙
          </div>
          {children}
        </div>
      </main>
      {guide && (
        <Sheet title="遊び方" close={() => showGuide(false)}>
          <Guide showSerial={!settings} />
        </Sheet>
      )}
    </>
  )
}

function Game({ logout }: { logout: () => void }) {
  const [initial] = useState(readSave)
  const [state, setState] = useState(initial.state)
  const [warning, warn] = useState(initial.warning)
  const [playing, play] = useState(false)
  const [tab, select] = useState<Tab>('chat')
  const [panel, open] = useState<Panel | null>(null)
  const [archive, setArchive] = useState<number | null>(null)
  const scroll = useRef<HTMLDivElement>(null)
  const [readingBack, setReadingBack] = useState(false)
  const scene = state && current(state)
  const delivery = state && deliveryFor(state)
  const waiting = delivery && delivery.type !== 'action'
  const autoDelay = delivery?.type === 'auto' ? delivery.delay : null
  const active = playing && tab === 'chat' && archive === null && !panel
  const close = () => open(null)
  function navigate(next: Tab, chapter: number | null = null) {
    setReadingBack(false)
    setArchive(chapter)
    select(next)
  }
  const home = () => {
    close()
    play(false)
    navigate('chat')
  }
  const showDoc = (doc: Doc) => open({ doc })
  const showMap = (map: Place) => open({ map })
  function review(puzzle: Puzzle) {
    if (state?.results[puzzle.id]) open({ puzzle })
    else navigate('puzzle')
  }

  useEffect(() => {
    if (!state) return
    try {
      localStorage.setItem(saveKey, JSON.stringify(state))
      warn('')
    } catch {
      warn('自動保存できません。このまま遊べますが、再読込で進行が失われる場合があります。')
    }
  }, [state])

  useEffect(() => {
    if (!active || !state || readingBack || autoDelay === null) return
    let timer: number | undefined
    // Always allow a full reading interval after returning from another window.
    const schedule = () => {
      window.clearTimeout(timer)
      if (document.hidden) return
      timer = window.setTimeout(() => {
        if (document.hidden || !scroll.current) return
        if (!atBottom(scroll.current)) {
          setReadingBack(true)
          return
        }
        setState((prev) => (prev && prev === state ? reveal(prev) : prev))
      }, autoDelay)
    }
    document.addEventListener('visibilitychange', schedule)
    schedule()
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', schedule)
    }
  }, [active, autoDelay, readingBack, state])

  useLayoutEffect(() => {
    const feed = scroll.current
    if (!feed || !playing) return
    if (tab !== 'chat' || archive !== null) {
      feed.scrollTop = 0
      return
    }
    const lines = feed.querySelectorAll<HTMLElement>('.timeline > :not(.chapter-end)')
    const lastLine = lines[lines.length - 1]
    // Keep the beginning of the last message visible, even with a chapter marker below it.
    if (lastLine && feed.scrollHeight - lastLine.offsetTop > feed.clientHeight - 12) {
      feed.scrollTop = lastLine.offsetTop - 12
      setReadingBack(!atBottom(feed))
    } else {
      feed.scrollTop = feed.scrollHeight
    }
    if (scene?.action.type === 'ending') {
      const direction = feed.querySelector<HTMLElement>('.narration:last-of-type')
      if (direction) feed.scrollTop = Math.min(feed.scrollTop, direction.offsetTop - 12)
    }
  }, [tab, archive, playing, state?.currentEventId, state?.shown])

  function submit(command: Command) {
    if (!state) return false
    const next = advance(state, command)
    if (next === state) return false
    setState(next)
    if (next.currentEventId === state.currentEventId) {
      scroll.current?.scrollTo(0, 0)
      return true
    }
    close()
    navigate('chat')
    return true
  }
  function reset() {
    try {
      localStorage.removeItem(saveKey)
      warn('')
    } catch {
      warn('端末の記録を削除できませんでした。ブラウザの保存設定を確認してください。')
      close()
      return
    }
    setState(null)
    home()
  }
  const notice = warning && (
    <div className="warning" role="alert">
      {warning}
    </div>
  )
  const settings = (
    <button aria-label="設定" className="icon" onClick={() => open('settings')}>
      <Settings size={21} />
    </button>
  )

  function title() {
    return (
      <Title settings={settings}>
        <div className="launch">
          <button
            className="primary start"
            onClick={() => {
              if (!state) setState(start())
              play(true)
            }}
          >
            {state ? <MailOpen /> : <Mail />}
            {state ? (scene?.action.type === 'ending' ? '記録を読む' : '続きから') : '調査を始める'}
            <ChevronRight />
          </button>
          <div className="meta">
            {scene ? (
              <>
                {chapters[scene.chapter][0]}　{chapters[scene.chapter][1]}
              </>
            ) : (
              <>
                <UsersRound />
                1〜4人
                <i />
                <Clock3 />
                約2〜3時間
              </>
            )}
          </div>
        </div>
        {notice}
      </Title>
    )
  }

  function game(state: State) {
    const { threads, docs, puzzles, locations } = historyOf(state)
    const { chapter, action: a } = current(state)
    const displayedChapter = archive ?? chapter
    const [no, name] = chapters[displayedChapter]
    const puzzle = !waiting && a.type === 'puzzle' ? a.question : null
    const ruby = createRuby()
    const ending = a.type === 'ending'
    function controls() {
      if (archive !== null)
        return (
          <button className="primary" onClick={() => navigate('chat')}>
            <MessageCircle />
            最新の通信に戻る
          </button>
        )
      if (waiting && readingBack)
        return (
          <button
            className="read-more"
            onClick={() => {
              const feed = scroll.current
              if (feed) feed.scrollTop = feed.scrollHeight
              setReadingBack(false)
            }}
          >
            最新のメッセージへ <ChevronDown size={18} />
          </button>
        )
      if (delivery?.type === 'tap')
        return (
          <button className="read-more" onClick={() => setState(reveal(state))}>
            タップで続きを読む <ChevronDown size={18} />
          </button>
        )
      if (waiting)
        return (
          <div className="receiving" role="status">
            受信中…
          </div>
        )
      switch (a.type) {
        case 'read':
          return (
            <button className="primary" onClick={() => showDoc(a.doc)}>
              <MailOpen />
              {a.doc === 'paper'
                ? '新聞を読む'
                : a.doc === 'old' || a.doc === 'changed'
                  ? '台帳を開く'
                  : '手紙を読む'}
              <ChevronRight />
            </button>
          )
        case 'reply':
          return (
            <button className="reply" onClick={() => submit(a)}>
              <Send size={19} />
              <span>{ruby(a.text)}</span>
            </button>
          )
        case 'arrive':
          return (
            <button className="primary" onClick={() => open('destination')}>
              <MapPin />
              目的地を確認
              <ChevronRight />
            </button>
          )
        case 'puzzle':
          return (
            <button className="primary" onClick={() => navigate('puzzle')}>
              <Search />
              {a.question.id}　謎解きへ
              <ChevronRight />
            </button>
          )
        case 'next':
          return (
            <button className="primary" onClick={() => submit(a)}>
              <span>{ruby(a.label)}</span>
              <ArrowRight />
            </button>
          )
        case 'nextChapter':
          return (
            <button className="primary" onClick={() => submit(a)}>
              次の章へ
              <ArrowRight />
            </button>
          )
        case 'ending':
          return (
            <button className="primary" onClick={home}>
              <Home />
              タイトルへ戻る
            </button>
          )
      }
    }
    return (
      <main className="game">
        <header className="top">
          <button className="icon" aria-label="タイトルへ戻る" onClick={home}>
            <Home size={21} />
          </button>
          <div>
            <small>
              {archive !== null ? '通信履歴　' : ''}
              {no}
            </small>
            <h1>{name}</h1>
          </div>
          {settings}
        </header>
        {notice}
        <div
          className="scroller"
          ref={scroll}
          onScroll={(e) => {
            const el = e.currentTarget
            if (tab === 'chat' && archive === null) setReadingBack(!atBottom(el))
          }}
        >
          {/* Keep the answer field mounted while checking the correspondence or files. */}
          <section className="puzzle-page" hidden={tab !== 'puzzle'} aria-label="謎解き">
            <h2>
              <Search size={22} />
              謎解き
            </h2>
            {puzzle ? (
              <Question
                key={puzzle.id}
                p={puzzle}
                state={state}
                onRailwayChange={(q01) => setState({ ...state, q01 })}
                onDockChange={(q02) => setState({ ...state, q02 })}
                onCargoChange={(q04) => setState({ ...state, q04 })}
                onFreightChange={(q05) => setState({ ...state, q05 })}
                showDoc={showDoc}
                getHint={() => setState(hint(state))}
                submit={submit}
              />
            ) : (
              <div className="paper puzzle-empty">
                {ending ? <Check size={32} /> : <Mail size={32} />}
                <h3>{ending ? 'すべての調査が終わりました' : '現在、解く謎はありません'}</h3>
                <p>
                  {ending
                    ? '調査手帳でこれまでの謎を読み返せます。'
                    : '通信を進めると、ここに謎が届きます。'}
                </p>
                <button className="primary" onClick={() => navigate(ending ? 'book' : 'chat')}>
                  {ending ? '調査手帳を開く' : '通信に戻る'}
                  <ChevronRight />
                </button>
              </div>
            )}
          </section>
          {tab === 'puzzle' ? null : tab === 'chat' ? (
            <div key={displayedChapter} className="timeline" role="log" aria-label={no + 'の通信履歴'}>
              <Thread
                lines={threads[displayedChapter]}
                initial={state.currentEventId === 'letter'}
                open={showDoc}
                showMap={showMap}
                review={review}
              />
              {(displayedChapter < chapter || (a.type === 'nextChapter' && !waiting)) && (
                <div className="orn chapter-end">{no}　了</div>
              )}
              {ending && displayedChapter === chapter && (
                <div className="fin">
                  <Wings />
                  <h2>
                    変わることで、
                    <br />
                    残り続ける街。
                  </h2>
                  <small>横濱時空通信　終</small>
                </div>
              )}
            </div>
          ) : tab === 'files' ? (
            <div className="collection">
              <h2>取得資料</h2>
              {docs.length === 0 && <p>届いた手紙や記録がここに並びます。</p>}
              {docs
                .slice()
                .reverse()
                .map((id) => (
                  <FileCard key={id} id={id} open={showDoc} />
                ))}
            </div>
          ) : (
            <div className="collection">
              <h2>調査手帳</h2>
              <MapHistory
                locations={locations}
                pending={a.type === 'arrive' && !waiting}
                showMap={showMap}
              />
              <button className="book-row" onClick={() => navigate('files')}>
                <Files />
                取得資料　{docs.length} 件<ChevronRight />
              </button>
              <h3>通信履歴</h3>
              {chapters.slice(0, chapter + 1).map(([num, title], i) => (
                <button key={num} className="book-row" onClick={() => navigate('chat', i)}>
                  {num}　{title}
                  {chapter === i && <small>現在</small>}
                  <ChevronRight />
                </button>
              ))}
              <h3>謎の記録</h3>
              {!puzzles.length && <p>出会った謎をあとから確認できます。</p>}
              {puzzles.map((p) => (
                <button key={p.id} className="book-row" onClick={() => review(p)}>
                  <b>{p.id}</b>
                  <span>{ruby(places[p.place][1])}</span>
                  <small>
                    {state.results[p.id] === 'solved'
                      ? '正解　' + p.answer
                      : state.results[p.id]
                        ? 'スキップ'
                        : '調査中'}
                  </small>
                  <ChevronRight />
                </button>
              ))}
            </div>
          )}
        </div>
        {tab === 'chat' && <div className="action">{controls()}</div>}
        <nav>
          {tabs.map(([key, label, Icon]) => (
            <button
              key={key}
              aria-current={tab === key ? 'page' : undefined}
              onClick={() => {
                if (key === 'chat' && key === tab && scroll.current)
                  scroll.current.scrollTop = scroll.current.scrollHeight
                navigate(key)
              }}
            >
              <span className={key === 'puzzle' && puzzle && tab !== 'puzzle' ? 'available' : ''}>
                <Icon size={21} />
              </span>
              {label}
            </button>
          ))}
        </nav>
      </main>
    )
  }

  function modal() {
    if (!panel) return null
    const a = scene?.action
    let title, body
    if (panel === 'guide') {
      title = '遊び方'
      body = <Guide />
    } else if (panel === 'settings') {
      title = '設定'
      body = (
        <div className="settings">
          <button onClick={() => open('guide')}>
            <BookOpen />
            遊び方
            <ChevronRight />
          </button>
          {playing && (
            <button onClick={home}>
              <Home />
              タイトルへ戻る
            </button>
          )}
          <button onClick={logout}>
            <LogOut />
            ログアウト
          </button>
          {(state || warning) && (
            <button className="danger" onClick={() => open('reset')}>
              <RotateCcw />
              記録をリセット
            </button>
          )}
          <p className="note">
            横濱時空通信　試作版 Ver. 0.2
            <br />
            {state && warning
              ? 'ログアウトすると、保存できなかった進行が失われます。'
              : 'ログアウトしても、このブラウザに保存された記録は残ります。'}
          </p>
        </div>
      )
    } else if (panel === 'reset') {
      title = '記録のリセット'
      body = (
        <>
          <p>この端末の通信履歴、資料、解答の記録をすべて消してタイトルへ戻ります。元には戻せません。</p>
          <button className="primary red" onClick={reset}>
            <Check />
            記録を消す
          </button>
          <button className="link" onClick={close}>
            キャンセル
          </button>
        </>
      )
    } else if (panel === 'destination' && a?.type === 'arrive') {
      title = '次の目的地'
      body = <Destination place={a.place} arrive={() => submit(a)} />
    } else if (typeof panel === 'object' && 'map' in panel) {
      title = '目的地の地図'
      body = <Destination place={panel.map} />
    } else if (typeof panel === 'object' && 'doc' in panel) {
      title = panel.doc === 'last' ? '現代のアーカイブ' : '調査資料'
      body = (
        <Paper
          id={panel.doc}
          done={a?.type === 'read' && a.doc === panel.doc && !waiting ? () => submit(a) : undefined}
        />
      )
    } else if (typeof panel === 'object' && 'puzzle' in panel && state) {
      title = '謎の調査'
      body = (
        <Question p={panel.puzzle} state={state} getHint={() => setState(hint(state))} submit={submit} />
      )
    }
    return (
      <Sheet key={title} title={title!} close={close}>
        {body}
      </Sheet>
    )
  }

  return (
    <>
      {playing && state ? game(state) : title()}
      {modal()}
    </>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
