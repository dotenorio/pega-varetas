import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  DEFAULT_COLORS, defaultColors, createPlayer, score, taken, remaining, canAdd, changeSticks,
  resetScores, isOver, leaders, initials, formatPoints, parseCount, restore
} from '../src/game.js'

const colors = defaultColors()
const color = id => colors.find(item => item.id === id)

function withSticks (name, sticks) {
  return { ...createPlayer(name), sticks }
}

test('default set has 41 sticks and the black one is worth the most', () => {
  assert.equal(DEFAULT_COLORS.reduce((sum, item) => sum + item.sticks, 0), 41)
  assert.deepEqual(color('black'), { id: 'black', name: 'Preto', points: 100, sticks: 1 })
})

test('defaultColors returns copies, so editing them keeps the defaults', () => {
  const copy = defaultColors()
  copy[0].points = 999
  assert.equal(DEFAULT_COLORS[0].points, 5)
})

test('score multiplies each color by its points', () => {
  const player = withSticks('Ana', { yellow: 2, blue: 1, black: 1 })
  assert.equal(score(player, colors), 2 * 5 + 35 + 100)
  assert.equal(score(createPlayer('Bia'), colors), 0)
})

test('score follows the points the players set', () => {
  const custom = colors.map(item => item.id === 'yellow' ? { ...item, points: 1 } : item)
  assert.equal(score(withSticks('Ana', { yellow: 3 }), custom), 3)
})

test('sticks taken and left on the table count every player', () => {
  const players = [withSticks('Ana', { red: 4 }), withSticks('Bia', { red: 3 })]
  assert.equal(taken(players, 'red'), 7)
  assert.equal(remaining(players, color('red')), 7)
  assert.equal(remaining(players, color('black')), 1)
})

test('a color cannot go past the sticks in the set', () => {
  let players = [createPlayer('Ana'), createPlayer('Bia')]
  players = changeSticks(players, 0, color('black'), 1)
  assert.equal(players[0].sticks.black, 1)
  assert.equal(canAdd(players, color('black')), false)

  const same = changeSticks(players, 1, color('black'), 1)
  assert.equal(same, players)
})

test('a count never goes below zero', () => {
  const players = [createPlayer('Ana')]
  assert.equal(changeSticks(players, 0, color('green'), -1), players)
})

test('changing sticks does not modify the original players', () => {
  const players = [createPlayer('Ana')]
  const next = changeSticks(players, 0, color('green'), 1)
  assert.deepEqual(players[0].sticks, {})
  assert.equal(next[0].sticks.green, 1)
})

test('resetScores keeps the players and zeroes their sticks', () => {
  const players = resetScores([withSticks('Ana', { red: 2 })])
  assert.equal(players[0].name, 'Ana')
  assert.equal(score(players[0], colors), 0)
})

test('the game is over only when every stick is taken', () => {
  const all = Object.fromEntries(colors.map(item => [item.id, item.sticks]))
  assert.equal(isOver([withSticks('Ana', all)], colors), true)
  assert.equal(isOver([withSticks('Ana', { ...all, yellow: 13 })], colors), false)
  assert.equal(isOver([createPlayer('Ana')], colors.map(item => ({ ...item, sticks: 0 }))), false)
})

test('leaders finds the winner, every player on a tie, and nobody at zero', () => {
  const ana = withSticks('Ana', { red: 1 })
  const bia = withSticks('Bia', { yellow: 10 })
  const caio = withSticks('Caio', { blue: 1 })
  assert.deepEqual(leaders([ana, caio], colors), [0])
  assert.deepEqual(leaders([caio, ana, bia], colors), [1, 2])
  assert.deepEqual(leaders([createPlayer('Ana'), createPlayer('Bia')], colors), [])
})

test('initials use two letters of one name, or first and last initials', () => {
  assert.equal(initials('fernando'), 'Fe')
  assert.equal(initials('Ana Maria Lima'), 'AL')
  assert.equal(initials('  Jo  '), 'Jo')
  assert.equal(initials('É'), 'É')
  assert.equal(initials(''), '?')
})

test('formatPoints writes singular and thousands', () => {
  assert.equal(formatPoints(0), '0 pontos')
  assert.equal(formatPoints(1), '1 ponto')
  assert.equal(formatPoints(1250), '1.250 pontos')
})

test('parseCount accepts whole numbers only', () => {
  assert.equal(parseCount('14'), 14)
  assert.equal(parseCount(' 0 '), 0)
  assert.equal(parseCount(7), 7)
  assert.equal(parseCount(''), null)
  assert.equal(parseCount('-1'), null)
  assert.equal(parseCount('2.5'), null)
  assert.equal(parseCount('abc'), null)
  assert.equal(parseCount('1000', 999), null)
})

test('restore brings back a saved game', () => {
  const saved = JSON.parse(JSON.stringify({
    players: [withSticks('Ana', { red: 2 }), withSticks('Bia', {})],
    colors: colors.map(item => item.id === 'red' ? { ...item, points: 60 } : item),
    active: 1
  }))
  const game = restore(saved)
  assert.equal(game.players.length, 2)
  assert.equal(game.players[0].sticks.red, 2)
  assert.equal(game.active, 1)
  assert.equal(game.colors.find(item => item.id === 'red').points, 60)
})

test('restore ignores damaged data instead of breaking the page', () => {
  assert.deepEqual(restore(null), { players: [], colors: defaultColors(), active: 0 })
  assert.deepEqual(restore('texto'), { players: [], colors: defaultColors(), active: 0 })

  const game = restore({
    players: [{ name: '' }, null, { name: 'Ana', sticks: { red: 'x', blue: -2, green: 3, pink: 9 } }],
    colors: [{ id: 'red', points: 'muito', sticks: 20 }, { id: 'pink', points: 1, sticks: 1 }],
    active: 7
  })
  assert.equal(game.players.length, 1)
  assert.deepEqual(game.players[0].sticks, { green: 3 })
  assert.equal(game.active, 0)
  assert.deepEqual(game.colors.find(item => item.id === 'red'), { id: 'red', name: 'Vermelho', points: 50, sticks: 20 })
  assert.equal(game.colors.length, 5)
})

test('restore keeps at most six players', () => {
  const players = Array.from({ length: 8 }, (_, i) => createPlayer(`J${i}`))
  assert.equal(restore({ players }).players.length, 6)
})
