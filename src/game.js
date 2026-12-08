// Pega Varetas scoring. Pure functions, shared by the page and the tests.

export const MIN_PLAYERS = 2
export const MAX_PLAYERS = 6

// Usual points and number of sticks of each color. Players can change both,
// since sets vary between makers and families agree on their own points.
export const DEFAULT_COLORS = [
  { id: 'yellow', name: 'Amarelo', points: 5, sticks: 14 },
  { id: 'green', name: 'Verde', points: 10, sticks: 6 },
  { id: 'blue', name: 'Azul', points: 35, sticks: 6 },
  { id: 'red', name: 'Vermelho', points: 50, sticks: 14 },
  { id: 'black', name: 'Preto', points: 100, sticks: 1 }
]

export function defaultColors () {
  return DEFAULT_COLORS.map(color => ({ ...color }))
}

export function createPlayer (name) {
  return { name: name.trim(), sticks: {} }
}

export function sticksOf (player, colorId) {
  return player.sticks[colorId] || 0
}

export function score (player, colors) {
  return colors.reduce((total, color) => total + sticksOf(player, color.id) * color.points, 0)
}

// Sticks of a color already picked up by all players together.
export function taken (players, colorId) {
  return players.reduce((total, player) => total + sticksOf(player, colorId), 0)
}

export function remaining (players, color) {
  return Math.max(0, color.sticks - taken(players, color.id))
}

export function canAdd (players, color) {
  return remaining(players, color) > 0
}

// Returns new players with one more (delta 1) or one less (delta -1) stick
// of the color for the player at index; unchanged when not allowed.
export function changeSticks (players, index, color, delta) {
  const current = sticksOf(players[index], color.id)
  if (delta > 0 && !canAdd(players, color)) return players
  if (delta < 0 && current === 0) return players
  return players.map((player, i) => i === index
    ? { ...player, sticks: { ...player.sticks, [color.id]: current + delta } }
    : player)
}

export function resetScores (players) {
  return players.map(player => ({ ...player, sticks: {} }))
}

// The game ends when every stick of every color has been picked up.
export function isOver (players, colors) {
  const total = colors.reduce((sum, color) => sum + color.sticks, 0)
  return total > 0 && colors.every(color => remaining(players, color) === 0)
}

// Indexes of the players with the highest score; several on a tie, none
// while nobody has scored.
export function leaders (players, colors) {
  const scores = players.map(player => score(player, colors))
  const best = Math.max(0, ...scores)
  if (best === 0) return []
  return scores.flatMap((value, i) => value === best ? [i] : [])
}

// Two letters for the player's button: "Fernando" -> "Fe", "Ana Lima" -> "AL".
export function initials (name) {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return '?'
  if (words.length === 1) {
    const [first = '', second = ''] = [...words[0]]
    return first.toUpperCase() + second.toLowerCase()
  }
  return ([...words[0]][0] + [...words[words.length - 1]][0]).toUpperCase()
}

export function formatPoints (value) {
  return value === 1 ? '1 ponto' : `${value.toLocaleString('pt-BR')} pontos`
}

// A whole number from 0 to max, or null when the field holds something else.
export function parseCount (value, max = 9999) {
  const text = String(value).trim()
  if (!/^\d+$/.test(text)) return null
  const number = Number(text)
  return number <= max ? number : null
}

// Rebuilds a saved game, dropping anything malformed, so a damaged or old
// entry in localStorage never breaks the page.
export function restore (saved) {
  const colors = defaultColors()
  const data = saved && typeof saved === 'object' ? saved : {}

  if (Array.isArray(data.colors)) {
    for (const color of colors) {
      const stored = data.colors.find(item => item && item.id === color.id)
      if (!stored) continue
      const points = parseCount(stored.points)
      const sticks = parseCount(stored.sticks)
      if (points !== null) color.points = points
      if (sticks !== null) color.sticks = sticks
    }
  }

  const players = (Array.isArray(data.players) ? data.players : [])
    .filter(player => player && typeof player.name === 'string' && player.name.trim())
    .slice(0, MAX_PLAYERS)
    .map(player => {
      const restored = createPlayer(player.name)
      for (const color of colors) {
        const count = parseCount(player.sticks?.[color.id] ?? 0)
        if (count) restored.sticks[color.id] = count
      }
      return restored
    })

  const active = Number.isInteger(data.active) && data.active >= 0 && data.active < players.length
    ? data.active
    : 0

  return { players, colors, active }
}
