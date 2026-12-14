// Curated for adult readers. Keep the original story strings free of markup.
const readings: Record<string, string> = {
  三崎: 'みさき',
  航太郎: 'こうたろう',
  久世: 'くぜ',
  宗一郎: 'そういちろう',

  横濱: 'よこはま',
  横濱港報: 'よこはまこうほう',
  桜木町: 'さくらぎちょう',
  新港埠頭: 'しんこうふとう',
  汽車道: 'きしゃみち',
  日本丸: 'にっぽんまる',
  港一号橋梁: 'みなといちごうきょうりょう',
  大さん橋: 'おおさんばし',

  船渠: 'せんきょ',
  埠頭: 'ふとう',
  波止場: 'はとば',
  桟橋: 'さんばし',
  臨港鉄道: 'りんこうてつどう',
  鉄軌道: 'てっきどう',
  転車台: 'てんしゃだい',
  防波堤: 'ぼうはてい',
  帆船: 'はんせん',
  煉瓦: 'れんが',
  汽笛: 'きてき',
  荷役: 'にやく',
  荷扱所: 'にあつかいじょ',
  荷姿: 'にすがた',
  荷札: 'にふだ',
  引渡証: 'ひきわたししょう',
  搬入簿: 'はんにゅうぼ',
  搬出簿: 'はんしゅつぼ',
  壱個: 'いっこ',
  瓩: 'キログラム',

  便箋: 'びんせん',
  頁: 'ページ',
  碑文: 'ひぶん',
  忽然: 'こつぜん',
  嫌疑: 'けんぎ',
  抄訳: 'しょうやく',
  書簡: 'しょかん',
  内諾: 'ないだく',
  顛末: 'てんまつ',
  遺稿: 'いこう',
}

// Prefer full names like 新港埠頭 over their shorter components.
const terms = Object.keys(readings).sort((a, b) => b.length - a.length)
const pattern = new RegExp(terms.join('|'), 'gu')

export type Part = { text: string; reading?: string }

// Each chapter, document, destination and question gets its own reader.
// Process the fields in priority order, never sharing a reader across React renders.
export function createReader() {
  const seen = new Set<string>()
  return (text: string): Part[] => {
    const parts: Part[] = []
    let start = 0
    for (const match of text.matchAll(pattern)) {
      const word = match[0]
      if (seen.has(word)) continue
      if (match.index > start) parts.push({ text: text.slice(start, match.index) })
      parts.push({ text: word, reading: readings[word] })
      seen.add(word)
      start = match.index + word.length
    }
    if (start < text.length) parts.push({ text: text.slice(start) })
    return parts
  }
}

export function normalizeAnswer(input: string) {
  return input
    .normalize('NFKC')
    .replace(/\s/g, '')
    .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 96))
}
