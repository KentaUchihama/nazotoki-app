import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { advance, historyOf, ready, restore, reveal, start } from '../src/game.ts'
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

test('桜木町駅の案内先は鉄道創業の地記念碑のピンを指す', () => {
  assert.deepEqual(destinationMaps.station, {
    lat: 35.4494718,
    lng: 139.6319939,
    label: '鉄道創業の地記念碑',
  })
})

test('同じエリアの調査地点もそれぞれ別の位置を示す', () => {
  const destinations = Object.keys(destinationMaps) as Place[]
  assert.equal(new Set(destinations.map(googleMapsUrl)).size, destinations.length)
})

test('再開後も手帳には解放済みの地図だけ、通信には到着済みの地点だけが残る', () => {
  let state = start()
  const visited: Place[] = []
  for (const { action } of scenes) {
    while (!ready(state)) {
      assert.deepEqual(historyOf(state).locations, visited)
      state = reveal(state)
    }
    const { locations, threads } = historyOf(restore(JSON.stringify(state)))
    const arrivals = threads.flat().flatMap((line) => (line.type === 'visit' ? [line.place] : []))
    assert.deepEqual(arrivals, visited)
    if (action.type === 'arrive') visited.push(action.place)
    assert.deepEqual(locations, visited)
    if (action.type === 'ending') break
    state = advance(state, action.type === 'puzzle' ? { type: 'skip' } : action)
  }
  assert.deepEqual(visited, stops)
})
