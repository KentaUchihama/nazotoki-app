export const people = {
  k: '三崎 航太郎',
  s: '久世 宗一郎',
  h: 'エドワード・ハリス',
  me: 'あなた',
}
export const places = {
  station: ['桜木町駅', '鉄道創業の地記念碑', '駅前で、横浜の鉄道の始まりを伝える記念碑を探そう。'],
  dock2: [
    'ドックヤードガーデン',
    '旧・第二号ドック',
    'ランドマークタワーの足元へ。上から石造りの船渠を見渡せる場所を探そう。',
  ],
  dock1: [
    '日本丸メモリアルパーク',
    '旧・第一号ドック',
    '白い帆船、日本丸を目印に、船の姿を横から観察してみよう。',
  ],
  rail: ['汽車道', '線路跡', '海を渡る遊歩道へ。足元に残された二本のレールを探そう。'],
  bridge: [
    '汽車道',
    '港一号橋梁',
    '線路に沿って、鉄骨の組まれた橋へ。通路をふさがないところで立ち止まろう。',
  ],
  wh2: [
    '横浜赤レンガ倉庫',
    '赤レンガ倉庫 2号館',
    '海沿いに並ぶ赤い建物のうち、長いほうの棟を目印にしよう。',
  ],
  wh1: [
    '横浜赤レンガ倉庫',
    '赤レンガ倉庫 1号館',
    '広場を挟んで向かい合うもう一つの棟へ。建物の外から調べよう。',
  ],
  turn: [
    '象の鼻パーク',
    '鉄軌道と転車台',
    '海沿いの公園で、荷物を運んだ鉄軌道と円形の転車台の跡を探そう。',
  ],
  pioneers: [
    '象の鼻エリア',
    'みなとを造った偉人たち',
    '港づくりに携わった人たちを紹介する案内を探そう。',
  ],
  wall: ['象の鼻パーク', '象の鼻防波堤', '海へ弧を描いて伸びる防波堤を、安全な陸側から眺めよう。'],
  pier: [
    '横浜港大さん橋',
    '国際客船ターミナル 屋上',
    '屋上広場で、歩いてきた港の景色を一望できる場所に立とう。',
  ],
}
export type Place = keyof typeof places

// Map centers in WGS84. For a search area, mark a nearby landmark, not the puzzle object.
export const destinationMaps = {
  station: { lat: 35.4494718, lng: 139.6319939, label: '鉄道創業の地記念碑' },
  dock2: { lat: 35.455013, lng: 139.632256, label: 'ドックヤードガーデン' },
  dock1: { lat: 35.453754, lng: 139.632326, label: '帆船日本丸' },
  rail: { lat: 35.452502, lng: 139.632644, label: '汽車道の入口（桜木町側）' },
  bridge: { lat: 35.452625, lng: 139.633257, label: '港一号橋梁' },
  wh2: { lat: 35.45261, lng: 139.642882, label: '赤レンガ倉庫 2号館' },
  wh1: { lat: 35.452141, lng: 139.64341, label: '赤レンガ倉庫 1号館' },
  turn: { lat: 35.448721, lng: 139.643774, label: '鉄軌道と転車台の案内板' },
  pioneers: { lat: 35.449639, lng: 139.643142, label: '象の鼻テラス周辺' },
  wall: { lat: 35.44919, lng: 139.645392, label: '象の鼻防波堤の陸側' },
  pier: { lat: 35.451745, lng: 139.647783, label: '大さん橋国際客船ターミナル' },
} satisfies Record<Place, { lat: number; lng: number; label: string }>

export function googleMapsUrl(place: Place) {
  const { lat, lng } = destinationMaps[place]
  return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(`${lat},${lng}`)
}

export type DocumentTemplate =
  | 'letter'
  | 'press'
  | 'notebook'
  | 'cargo'
  | 'route'
  | 'experiment'
  | 'journal'
  | 'plan'
  | 'archive'
  | 'blueprint'

export type Material = {
  template: DocumentTemplate
  title: string
  label: string
  style: 'letter' | 'press' | 'record' | 'map'
  body: string
  version?: '原記録' | '改変後' | '復元後'
  from?: keyof typeof people
}
export const signalCaption = '【数字と通信符号の対応表】'
export const documents = {
  first: {
    template: 'letter',
    title: '航太郎からの手紙',
    label: '大正二年十一月十三日',
    style: 'letter',
    from: 'k',
    body: `突然の手紙を許してほしい。
僕は三崎航太郎という新聞記者だ。

実は今、少々困ったことになっている。先日まで取材していた発明品が盗まれ、どういうわけか僕が犯人だと疑われてしまった。好奇心が身を滅ぼすとは、よく言ったものだね。

しかし、僕は断じて盗んではいない。どうか僕に代わって、事件を調べてくれないだろうか。

取材の始まりは、いつもあの駅だった。まずは横濱駅へ向かってほしい。詳しい話は、それからだ。

三崎 航太郎`,
  },
  paper: {
    template: 'press',
    title: '横濱港報',
    label: '大正二年十一月十三日号',
    style: 'press',
    body: `無線電信機、忽然と消ゆ
新聞記者に嫌疑

英国より持ち込まれた試験用の無線電信機が、十一日夜、新港埠頭にて所在不明となった。

関係者の話によれば、同機は船舶と陸地を結ぶ長距離無線の試験に用いられたもの。現場付近で目撃され、詳しい取材記録を所持していた新聞記者、三崎航太郎に嫌疑がかけられている。

本人は関与を強く否定。捜査は続いている。`,
  },
  drawing: {
    template: 'blueprint',
    title: '取材で入手した図面',
    label: '横濱船渠　第二号ドック',
    style: 'map',
    from: 'k',
    body: '青いシールを使い、ドックを水で満たそう。',
  },
  notes: {
    template: 'notebook',
    title: '航太郎の取材手帳',
    label: '十月某日　横濱船渠にて',
    style: 'record',
    from: 'k',
    body: `沖合の船から、陸へ電信を送る実験。海の上に電線を張らずに済む！

英国の無線研究者、エドワード・ハリス氏が試験機とともに来日。陸上の手配を引き受けたのは、港湾技術者の久世宗一郎氏。

実験の最中、船から送った覚えのない符号が混じったという。今度こそ、詳しく聞いてみたい。`,
  },
  cipherLetter: {
    template: 'letter',
    title: '航太郎からの手紙',
    label: '大正二年十一月十三日',
    style: 'letter',
    from: 'k',
    body: `未来の君へ。

ハリスさんは、短い音と長い音を組み合わせて信号を送っていた。

実験室で見かけた数字の符号を、ここに書き残しておく。

${signalCaption}

いつか、君の調査の役に立つことを願っている。

三崎 航太郎`,
  },
  handover: {
    template: 'cargo',
    title: '貨物引渡証',
    label: '十一月十日　横濱船渠',
    style: 'record',
    body: `貨物番号　　Y-0713
品名　　　　無線試験機
荷姿　　　　木箱壱個
重量　　　　三十八瓩（kg）

引渡先　　　臨港鉄道　貨物係
行先　　　　新港埠頭

取扱注意。開封は研究者立ち会いのこと。`,
  },
  route: {
    template: 'route',
    title: '貨物運搬の略図',
    label: '臨港鉄道　貨車運行控',
    style: 'map',
    body: `十一月十日　新港埠頭行き
貨車乙　木箱一個　Y-0713

橋を渡り、埠頭の荷扱所まで。倉庫の番号は搬入簿を参照のこと。`,
  },
  log: {
    template: 'experiment',
    title: '非公開の実験記録',
    label: '英国実験団　抄訳',
    style: 'record',
    from: 'h',
    body: `十月二十四日　受信
船からの信号に、未知の電文と画像が混入。日付は遠い未来を指す。波止場の形が、我々の知るものと異なる。

「……造船所、移転……」
「……貨物鉄道、廃止……」
「……倉庫の役割を終え……」

十月二十八日　送信
私の留守中、許可のない送信試験が行われた形跡あり。送信先は不明。`,
  },
  manifest: {
    template: 'cargo',
    title: '新港埠頭の搬入簿',
    label: '十一月十日　荷扱所',
    style: 'record',
    body: `第一号倉庫　Y-0712　織物
第二号倉庫　Y-0713　木箱　三十八瓩
第二号倉庫　Y-0714　茶箱

特記　Y-0713 は英国への返送を待つ。`,
  },
  old: {
    template: 'archive',
    title: '港の建物台帳',
    label: '現代・横浜港アーカイブ',
    style: 'record',
    version: '原記録',
    body: '旧第一号倉庫・旧第二号倉庫\n\n貨物倉庫としての役目を終えた二棟。煉瓦の壁は保存され、現在は多くの人が訪れる文化・商業施設となっている。',
  },
  changed: {
    template: 'archive',
    title: '港の建物台帳',
    label: '現代・横浜港アーカイブ',
    style: 'record',
    version: '改変後',
    body: '旧第一号倉庫\n\n横濱港永久発展計画に伴い、新港埠頭は拡張。貨物取扱量の増大と設備の大型化に対応するため、旧第一号倉庫は撤去された。跡地には大型の荷役施設が建設された。',
  },
  records: {
    template: 'journal',
    title: '倉庫日誌と新聞社の勤務録',
    label: '十一月十一日　記録の写し',
    style: 'record',
    body: `第二号倉庫｜保管日誌
十八時　ハリス氏が木箱の中の装置を確認。
十九時半　木箱が所定の場所に見当たらず。

新聞社｜夜番の勤務録
十七時四十五分から二十時十五分まで、三崎記者と編集者が社内で原稿の校正にあたる。`,
  },
  harris: {
    template: 'letter',
    title: 'ハリスの書簡',
    label: '宛先の一部が欠けた写し・抄訳',
    style: 'letter',
    from: 'h',
    body: `港湾技術者　久……様

あなたが未来へ電文を送り、返事まで得たと伺いました。ですが、私はこの機械で街の行く末を変えることには協力できません。

機械は英国へ戻します。どうかご理解ください。

エドワード・ハリス`,
  },
  signed: {
    template: 'cargo',
    title: '臨時搬出簿',
    label: '十一月十一日　原本の取材メモ',
    style: 'record',
    body: `十九時十分　第二号倉庫より
木箱一個　Y-0713
引取人署名　久世 宗一郎
搬出許可印　なし

係員の証言
「久世さんご本人でした。書類はあとで届けるとおっしゃった。中身までは見ていません」`,
  },
  plan: {
    template: 'plan',
    title: '横濱港永久発展計画',
    label: '計画案・要旨',
    style: 'record',
    from: 's',
    body: `造船、鉄道、倉庫。三つの機能を既存の港湾地区に集中させ、一体として整備する。長期にわたる投資を絶やさず、今の港に働く人々の営みを未来へつなぐ。

関係者内諾済み。正式決定を待つ。

余白の走り書き
「二十日、？？？にて最終の打合せ」`,
  },
  future: {
    template: 'archive',
    title: '港湾整備のあゆみ',
    label: '現代・横浜港アーカイブ',
    style: 'record',
    version: '改変後',
    body: '計画は成功を収め、港には世界から貨物が集まった。大型船のため石造りの船渠は取り壊され、高架の貨物線が旧線に取って代わった。赤煉瓦の倉庫群も新設備に順次建て替えられた。',
  },
  restored: {
    template: 'archive',
    title: '港の建物台帳',
    label: '現代・横浜港アーカイブ',
    style: 'record',
    version: '復元後',
    body: '旧第一号倉庫・旧第二号倉庫\n\n貨物倉庫としての役目を終えた二棟。煉瓦の壁は保存され、現在は多くの人が訪れる文化・商業施設となっている。',
  },
  last: {
    template: 'letter',
    title: '相棒からの最後の手紙',
    label: '横浜港アーカイブ所蔵　三崎航太郎の遺稿',
    style: 'letter',
    from: 'k',
    body: `未来の相棒へ。

君がこの手紙を読むことはないのかもしれない。それでも、書いておこうと思う。

あの日以来、僕は港を歩くたびに、君が教えてくれた未来の景色を思い浮かべるようになった。

船のいない船渠。汽車の走らない鉄道。貨物のない赤煉瓦の倉庫。

どれも、僕にはまだ想像することしかできない。でも、いつかそこを歩く人々がいると思うと、なんだか嬉しくなるんだ。

僕はこれからも、この街のことを書き続けようと思う。本当にありがとう。

いつか、この街を歩く未来の君へ。
横濱は、今日も美しい街だろうか。

君の相棒　三崎 航太郎`,
  },
} satisfies Record<string, Material>
export type Doc = keyof typeof documents
export const material = (id: Doc): Material => documents[id]
