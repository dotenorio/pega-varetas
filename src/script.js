import {
  MIN_PLAYERS, MAX_PLAYERS, defaultColors, createPlayer, sticksOf, score, taken, remaining,
  canAdd, changeSticks, resetScores, isOver, leaders, initials, formatPoints, parseCount, restore
} from './game.js'

const STORAGE_KEY = 'pega-varetas'
const $ = selector => document.querySelector(selector)

let { players, colors, active } = load()

function load () {
  try {
    return restore(JSON.parse(window.localStorage.getItem(STORAGE_KEY)))
  } catch {
    return restore(null)
  }
}

function save () {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ players, colors, active }))
  } catch {
    // Private windows can refuse storage; the game still works until reload.
  }
}

function el (tag, props = {}, children = []) {
  const node = Object.assign(document.createElement(tag), props)
  node.append(...children)
  return node
}

function icon (id) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use')
  use.setAttribute('href', `#i-${id}`)
  svg.append(use)
  return svg
}

function sticksLabel (count) {
  return count === 1 ? '1 vareta' : `${count} varetas`
}

// ---------------------------------------------------------------- render

function render () {
  const playing = players.length > 0
  $('#setup').hidden = playing
  $('#game').hidden = !playing
  if (playing) renderGame()
  else renderSetup()
}

function renderSetup () {
  const list = $('#names')
  if (list.children.length === 0) {
    addNameField()
    addNameField()
  }
}

function addNameField () {
  const list = $('#names')
  const position = list.children.length + 1
  const input = el('input', {
    type: 'text',
    maxLength: 30,
    autocomplete: 'off',
    enterKeyHint: 'next',
    placeholder: `Jogador ${position}`,
    ariaLabel: `Nome do jogador ${position}`
  })
  const remove = el('button', { type: 'button', className: 'icon-button small', ariaLabel: 'Tirar este jogador' }, [icon('close')])
  remove.hidden = position <= MIN_PLAYERS
  remove.addEventListener('click', () => {
    remove.parentElement.remove()
    renumberNames()
  })
  list.append(el('li', {}, [input, remove]))
  $('#addName').hidden = list.children.length >= MAX_PLAYERS
  return input
}

function renumberNames () {
  const items = [...$('#names').children]
  items.forEach((item, i) => {
    const input = item.querySelector('input')
    input.placeholder = `Jogador ${i + 1}`
    input.ariaLabel = `Nome do jogador ${i + 1}`
  })
  $('#addName').hidden = items.length >= MAX_PLAYERS
}

function renderGame () {
  const top = leaders(players, colors)
  const player = players[active]
  const total = score(player, colors)

  $('#players').replaceChildren(...players.map((item, i) => {
    const button = el('button', {
      type: 'button',
      className: 'chip' + (top.includes(i) ? ' leading' : ''),
      ariaLabel: `${item.name}, ${formatPoints(score(item, colors))}`,
      title: item.name
    }, [initials(item.name)])
    button.setAttribute('aria-pressed', String(i === active))
    button.addEventListener('click', () => {
      active = i
      save()
      render()
    })
    return button
  }))

  $('#total').textContent = formatPoints(total)
  $('#playerName').textContent = player.name
  const leader = $('#leader')
  leader.hidden = !top.includes(active)
  leader.textContent = top.length > 1 ? 'Empatado' : 'Ganhando'

  $('#colors').replaceChildren(...colors.map(color => {
    const count = sticksOf(player, color.id)
    const minus = el('button', { type: 'button', className: 'round', ariaLabel: `Tirar uma vareta ${color.name.toLowerCase()}` }, [icon('minus')])
    const plus = el('button', { type: 'button', className: 'round', ariaLabel: `Somar uma vareta ${color.name.toLowerCase()}` }, [icon('plus')])
    minus.disabled = count === 0
    plus.disabled = !canAdd(players, color)
    minus.addEventListener('click', () => change(color, -1))
    plus.addEventListener('click', () => change(color, 1))

    const left = remaining(players, color)
    return el('li', { className: `color color-${color.id}` }, [
      minus,
      el('div', { className: 'count' }, [
        el('span', { className: 'number' }, [String(count)]),
        el('span', { className: 'label' }, [`${color.name} · ${formatPoints(color.points)}`]),
        el('span', { className: 'remaining' }, [left === 0 ? 'acabaram' : `${left} na mesa`])
      ]),
      plus
    ])
  }))

  const onTable = colors.reduce((sum, color) => sum + remaining(players, color), 0)
  $('#left').textContent = onTable === 0
    ? 'Todas as varetas já foram pegas.'
    : `Ainda ${onTable === 1 ? 'resta 1 vareta' : `restam ${onTable} varetas`} na mesa.`

  const full = players.length >= MAX_PLAYERS
  const addButton = $('#menuDialog button[value="add"]')
  addButton.disabled = full
  addButton.textContent = full ? `Adicionar jogador (máximo ${MAX_PLAYERS})` : 'Adicionar jogador'
}

function change (color, delta) {
  const wasOver = isOver(players, colors)
  const next = changeSticks(players, active, color, delta)
  if (next === players) return
  players = next
  save()
  render()
  if (!wasOver && isOver(players, colors)) showEnd()
}

// ---------------------------------------------------------------- dialogs

function open (dialog) {
  if (!dialog.open) dialog.showModal()
}

// Clicking the dark area around a dialog closes it, like a cancel.
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close('')
  })
}

for (const button of document.querySelectorAll('[data-open]')) {
  button.addEventListener('click', () => openById(button.dataset.open))
}

function openById (id) {
  if (id === 'configDialog') openConfig()
  else if (id === 'rulesDialog') openRules()
  else open(document.getElementById(id))
}

function confirmAction (text, yesLabel = 'Sim') {
  const dialog = $('#confirmDialog')
  $('#confirmText').textContent = text
  $('#confirmYes').textContent = yesLabel
  dialog.returnValue = ''
  open(dialog)
  return new Promise(resolve => {
    dialog.addEventListener('close', () => resolve(dialog.returnValue === 'yes'), { once: true })
  })
}

$('#menuDialog').addEventListener('close', async () => {
  const choice = $('#menuDialog').returnValue
  $('#menuDialog').returnValue = ''
  if (choice === 'add') openPlayer(null)
  else if (choice === 'config') openConfig()
  else if (choice === 'rules') openRules()
  else if (choice === 'restart') {
    if (await confirmAction('Zerar os pontos de todos e começar outra partida?', 'Recomeçar')) {
      players = resetScores(players)
      save()
      render()
    }
  } else if (choice === 'clear') {
    if (await confirmAction('Excluir todos os jogadores e os pontos deles?', 'Excluir')) {
      players = []
      active = 0
      save()
      $('#names').replaceChildren()
      render()
    }
  }
})

// Add (index null) or edit a player.
let editing = null

function openPlayer (index) {
  editing = index
  $('#playerTitle').textContent = index === null ? 'Novo jogador' : 'Editar jogador'
  $('#playerInput').value = index === null ? '' : players[index].name
  $('#playerError').hidden = true
  $('#removePlayer').hidden = index === null
  open($('#playerDialog'))
  $('#playerInput').focus()
}

$('#editPlayer').addEventListener('click', () => openPlayer(active))

$('#playerForm').addEventListener('submit', event => {
  if (event.submitter?.value !== 'save') return
  const name = $('#playerInput').value.trim()
  if (!name) {
    event.preventDefault()
    $('#playerError').textContent = 'Escreva o nome do jogador.'
    $('#playerError').hidden = false
    $('#playerInput').focus()
    return
  }
  if (editing === null) {
    players = [...players, createPlayer(name)]
    active = players.length - 1
  } else {
    players = players.map((player, i) => i === editing ? { ...player, name } : player)
  }
  save()
  render()
})

$('#removePlayer').addEventListener('click', async () => {
  const index = editing
  $('#playerDialog').close('')
  const name = players[index].name
  if (!await confirmAction(`Excluir ${name}? As varetas desse jogador voltam para a mesa.`, 'Excluir')) return
  players = players.filter((_, i) => i !== index)
  if (active >= players.length || active > index) active = Math.max(0, active - 1)
  if (players.length === 0) $('#names').replaceChildren()
  save()
  render()
})

function colorRows (editable) {
  return colors.map(color => {
    const cells = editable
      ? ['points', 'sticks'].map(field => el('td', {}, [el('input', {
          type: 'text',
          inputMode: 'numeric',
          name: `${color.id}-${field}`,
          value: String(color[field]),
          ariaLabel: `${field === 'points' ? 'Pontos' : 'Varetas'} da cor ${color.name.toLowerCase()}`
        })]))
      : [el('td', {}, [String(color.points)]), el('td', {}, [String(color.sticks)])]
    return el('tr', {}, [
      el('th', { scope: 'row' }, [el('span', { className: `swatch color-${color.id}` }), color.name]),
      ...cells
    ])
  })
}

function openRules () {
  $('#rulesRows').replaceChildren(...colorRows(false))
  open($('#rulesDialog'))
}

function openConfig () {
  $('#configRows').replaceChildren(...colorRows(true))
  $('#configError').hidden = true
  open($('#configDialog'))
}

$('#resetConfig').addEventListener('click', () => {
  for (const color of defaultColors()) {
    $(`#configRows [name="${color.id}-points"]`).value = color.points
    $(`#configRows [name="${color.id}-sticks"]`).value = color.sticks
  }
})

$('#configForm').addEventListener('submit', event => {
  if (event.submitter?.value !== 'save') return
  const fail = (message, input) => {
    event.preventDefault()
    $('#configError').textContent = message
    $('#configError').hidden = false
    input.focus()
  }

  const next = []
  for (const color of colors) {
    const pointsInput = $(`#configRows [name="${color.id}-points"]`)
    const sticksInput = $(`#configRows [name="${color.id}-sticks"]`)
    const points = parseCount(pointsInput.value)
    const sticks = parseCount(sticksInput.value, 999)
    const name = color.name.toLowerCase()
    if (points === null) return fail(`Os pontos da cor ${name} precisam ser um número inteiro.`, pointsInput)
    if (sticks === null) return fail(`A quantidade de varetas da cor ${name} precisa ser um número inteiro.`, sticksInput)
    const picked = taken(players, color.id)
    if (sticks < picked) {
      return fail(`Já pegaram ${sticksLabel(picked)} da cor ${name}. Diminua os pontos dos jogadores antes ou ponha pelo menos ${picked}.`, sticksInput)
    }
    next.push({ ...color, points, sticks })
  }
  colors = next
  save()
  render()
})

function showEnd () {
  const top = leaders(players, colors)
  const names = top.map(i => players[i].name)
  const best = top.length ? score(players[top[0]], colors) : 0

  if (top.length === 1) {
    $('#endTitle').textContent = `${names[0]} ganhou!`
    $('#endText').textContent = `com ${formatPoints(best)}`
  } else if (top.length > 1) {
    $('#endTitle').textContent = 'Empate!'
    $('#endText').textContent = `${names.slice(0, -1).join(', ')} e ${names.at(-1)}, com ${formatPoints(best)} cada`
  } else {
    $('#endTitle').textContent = 'Fim de jogo'
    $('#endText').textContent = 'Ninguém fez pontos.'
  }

  const ranking = players
    .map(player => ({ name: player.name, points: score(player, colors) }))
    .sort((a, b) => b.points - a.points)
  $('#ranking').replaceChildren(...ranking.map(item =>
    el('li', {}, [el('span', {}, [item.name]), el('b', {}, [formatPoints(item.points)])])))

  $('#endDialog').returnValue = ''
  open($('#endDialog'))
}

$('#endDialog').addEventListener('close', () => {
  if ($('#endDialog').returnValue !== 'again') return
  players = resetScores(players)
  active = 0
  save()
  render()
})

// ---------------------------------------------------------------- setup

$('#addName').addEventListener('click', () => addNameField().focus())

$('#setupForm').addEventListener('submit', event => {
  event.preventDefault()
  const names = [...$('#names').querySelectorAll('input')].map(input => input.value.trim()).filter(Boolean)
  if (names.length < MIN_PLAYERS) {
    $('#setupError').textContent = `Escreva o nome de pelo menos ${MIN_PLAYERS} jogadores.`
    $('#setupError').hidden = false
    $('#names input:placeholder-shown')?.focus()
    return
  }
  $('#setupError').hidden = true
  players = names.map(createPlayer)
  active = 0
  save()
  render()
})

// Enter in a name jumps to the next field instead of starting the game.
$('#names').addEventListener('keydown', event => {
  if (event.key !== 'Enter' || event.target.tagName !== 'INPUT') return
  const inputs = [...$('#names').querySelectorAll('input')]
  const next = inputs[inputs.indexOf(event.target) + 1]
  if (next) {
    event.preventDefault()
    next.focus()
  }
})

render()

// ---------------------------------------------------------------- offline

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').then(reg => {
    reg.addEventListener('updatefound', () => {
      const worker = reg.installing
      worker.addEventListener('statechange', () => {
        if (worker.state === 'installed' && navigator.serviceWorker.controller) {
          $('#updateBar').hidden = false
          $('#reload').addEventListener('click', () => worker.postMessage({ action: 'skipWaiting' }))
        }
      })
    })
  })

  // Reload when a new version takes over, but not on the very first visit,
  // when the first service worker simply starts controlling the page.
  const hadController = Boolean(navigator.serviceWorker.controller)
  let refreshing = false
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (refreshing || !hadController) return
    refreshing = true
    window.location.reload()
  })
}
