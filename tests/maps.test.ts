import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { destinationMaps, googleMapsUrl, places, type Place } from '../src/materials.ts'
import { scenes } from '../src/story.ts'

const stops = scenes.flatMap(({ action }) => (action.type === 'arrive' ? [action.place] : []))

test('全目的地に、地図の中心と同じ座標を指定した Google マップのリンクがある', () => {
  assert.deepEqual(new Set(stops), new Set(Object.keys(places)))
  for (const place of stops) {
    const { lat, lng, label } = destinationMaps[place]
    const image = readFileSync(new URL(`../public/maps/${place}.svg`, import.meta.url), 'utf8')
    assert.ok(image.includes(label), place)
    const url = new URL(googleMapsUrl(place))
    assert.equal(url.origin + url.pathname, 'https://www.google.com/maps/search/')
    assert.equal(url.searchParams.get('api'), '1')
    assert.equal(url.searchParams.get('query'), `${lat},${lng}`)
    assert.ok(image.includes(`中心 ${lat},${lng} /`), place)
  }
})

test('同じエリアの調査地点もそれぞれ別の位置を示す', () => {
  const destinations = Object.keys(destinationMaps) as Place[]
  assert.equal(new Set(destinations.map(googleMapsUrl)).size, destinations.length)
})
