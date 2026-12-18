import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { documents, material, type Doc } from '../src/materials.ts'
import type { Paper } from '../src/Cards.tsx'

// Use the same JSX and asset transforms as the app, with no listening server.
test('資料の表示内容と操作', async (t) => {
  const server = await createServer({
    configFile: false,
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  })
  t.after(() => server.close())
  const { Paper: Viewer } = (await server.ssrLoadModule('/src/Cards.tsx')) as { Paper: typeof Paper }
  const render = (id: Doc, done?: () => void) =>
    renderToStaticMarkup(createElement(Viewer, { id, done }))
  const text = (html: string) => html.replace(/<rt>.*?<\/rt>/g, '').replace(/<[^>]+>/g, '')
  for (const id of Object.keys(documents) as Doc[]) {
    await t.test(id, () => {
      const doc = material(id)
      const view = render(id)
      const body = view.split('class="transcript">')[1].split('</article>')[0]
      const transcript = id === 'cipherLetter' ? body.replace(/<thead>.*?<\/tbody>/s, '') : body
      assert.equal(text(transcript), renderToStaticMarkup(doc.body))
      assert.ok(text(view).includes(doc.title))
      assert.ok(text(view).includes(doc.label))
      if (doc.version) assert.ok(text(view).includes(doc.version))
      assert.doesNotMatch(view, /物語内の架空資料/)
      if (id === 'first') {
        assert.match(view, /aria-label="横濱 1913\.11 △ → ○"/)
        assert.match(view, /class="postmark-route"/)
        assert.doesNotMatch(view, /JAPAN/)
      } else {
        assert.doesNotMatch(view, /postmark-route/)
      }
      assert.equal(view.includes('document-caption'), Boolean(doc.from))
      assert.doesNotMatch(view, /読んで先へ進む|手紙を閉じる/)
    })
  }
  assert.match(
    render('first', () => {}),
    /読んで先へ進む/,
  )
  assert.match(
    render('last', () => {}),
    /手紙を閉じる/,
  )
  assert.doesNotMatch(render('paper'), /縦書き|横書き|data-horizontal/)
  assert.doesNotMatch(render('last'), /postmark/)
  const drawing = render('drawing')
  assert.match(drawing, /class="dock-document"/)
  assert.equal(drawing.match(/<text /g)?.length, 43)
  assert.doesNotMatch(drawing, /dock-trace|dock-sticker|ふねをつくれ|じっけんしつ|ハリス/)
  assert.match(render('route'), /freight-line/)
  for (const id of ['old', 'changed', 'restored', 'future'] as const) {
    assert.match(render(id), /folio-archive/)
  }
})
