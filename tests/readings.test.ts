import assert from 'node:assert/strict'
import test from 'node:test'
import { documents, people, places } from '../src/materials.ts'
import { createReader } from '../src/readings.ts'
import { scenes } from '../src/story.ts'

test('固有名詞を優先し、日常語にはルビを振らない', () => {
  const read = createReader()
  assert.deepEqual(read('横濱港報　新港埠頭の船渠を調べる。'), [
    { text: '横濱港報', reading: 'よこはまこうほう' },
    { text: '　' },
    { text: '新港埠頭', reading: 'しんこうふとう' },
    { text: 'の' },
    { text: '船渠', reading: 'せんきょ' },
    { text: 'を調べる。' },
  ])
})

test('同じ章や資料では初出だけに振り、別の章や再描画では読みを復元する', () => {
  const read = createReader()
  const name = read(people.k)
  assert.deepEqual(name, [
    { text: '三崎', reading: 'みさき' },
    { text: ' ' },
    { text: '航太郎', reading: 'こうたろう' },
  ])
  assert.deepEqual(read('三崎航太郎と久世、久世の手紙'), [
    { text: '三崎航太郎と' },
    { text: '久世', reading: 'くぜ' },
    { text: '、久世の手紙' },
  ])
  assert.deepEqual(createReader()(people.k), name)
})

test('通信・資料・目的地・問題の原文を空白や改行も含めて保つ', () => {
  const texts = Object.values(places).flat()
  for (const doc of Object.values(documents)) texts.push(doc.label, doc.title, doc.body)
  for (const { messages, action } of scenes) {
    for (const message of messages) if ('text' in message) texts.push(message.text)
    if (action.type === 'reply') texts.push(action.text)
    if (action.type === 'puzzle') {
      const { prompt, gimmick, hints, discovery } = action.question
      texts.push(prompt, gimmick, ...hints, discovery)
    }
  }
  for (const text of texts) {
    const parts = createReader()(text)
    assert.equal(parts.map((part) => part.text).join(''), text)
  }
})
