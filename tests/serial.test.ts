import assert from 'node:assert/strict'
import test from 'node:test'
import { demoSerial, hasSession, rememberSession, serialError } from '../src/serial.ts'

test('試用番号は数字だけでも、全角やハイフン付きで貼り付けても使える', () => {
  for (const value of [
    demoSerial,
    '19131113',
    ' １９１３－１１１３　',
    '１９１３ー１１１３',
    '1913 1113',
  ]) {
    assert.equal(serialError(value), '', value)
  }
})

test('空欄、桁数・形式の誤り、別の番号を区別する', () => {
  assert.match(serialError('　'), /入力してください/)
  for (const value of ['1913111', '191311130', '1913a1113', '191-31113', '1913--1113', '19131113!']) {
    assert.match(serialError(value), /8桁/, value)
  }
  assert.match(serialError('1913-1112'), /違います/)
})

test('タブにログイン状態だけを記録し、ログアウト時は他のキーを残す', (t) => {
  const data = new Map([['other', 'value']])
  const original = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage')
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'sessionStorage', original)
    else Reflect.deleteProperty(globalThis, 'sessionStorage')
  })
  Object.defineProperty(globalThis, 'sessionStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => data.set(key, value),
      removeItem: (key: string) => data.delete(key),
    },
  })
  assert.equal(hasSession(), false)
  rememberSession(true)
  assert.equal(hasSession(), true)
  assert.deepEqual([...data.values()], ['value', '1'])
  rememberSession(false)
  assert.equal(hasSession(), false)
  assert.deepEqual([...data], [['other', 'value']])
})
