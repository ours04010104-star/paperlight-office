import './style.css'
import { assignLocations } from './locations.js'

const $ = (id) => document.getElementById(id)
const paths = {
  floor: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  team: 'M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M14 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M17 4a4 4 0 0 1 0 7 M20 21v-2a4 4 0 0 0-3-3.9',
  layers: 'm3 8 9-5 9 5-9 5z M3 12l9 5 9-5 M3 16l9 5 9-5',
  coffee:
    'M3 8h13v7a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5z M16 9h2a3 3 0 0 1 0 6h-2 M5 3v2 M9 2v3 M13 3v2',
  minus: 'M5 12h14',
  plus: 'M5 12h14 M12 5v14',
  reset: 'M3 9a9 9 0 1 1 1 9 M3 3v6h6',
  expand: 'M8 3H3v5 M16 3h5v5 M21 16v5h-5 M8 21H3v-5',
  orbit:
    'M21 12c0 3-4 5-9 5s-9-2-9-5 4-5 9-5 9 2 9 5 M10 3c3 1 6 6 7 11s0 8-2 7 M6 10l-3 2-2-3',
  search: 'M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0 M15 15l6 6',
  close: 'M5 5l14 14 M19 5 5 19',
  inspect: 'M8 5h11v11 M19 5 6 18',
}
function icons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((el) => {
    const key = el.dataset.icon
    el.innerHTML =
      '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="' +
      paths[key] +
      '"/></svg>'
  })
}
const escape = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        c
      ],
  )
const statuses = ['working', 'idle', 'paused']
const palette = [
  ['#e8d6b5', '#6b5030'],
  ['#d9e5d1', '#3d6148'],
  ['#cddfe1', '#42636a'],
  ['#ecd8cf', '#805c4a'],
]
let agents = [],
  locations = new Map(),
  office = null,
  coffee = false,
  tab = 'floor',
  selected = null
function avatar(a, extra = '') {
  const [bg, fg] = palette[agents.indexOf(a) % 4]
  const initials = a.name
    .split(/\s+/)
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase()
  return (
    '<span class="avatar ' +
    extra +
    '" style="--tint:' +
    bg +
    ';--tone:' +
    fg +
    '">' +
    escape(initials) +
    '</span>'
  )
}
function statusPill(a) {
  return (
    '<span class="status-pill"><i class="dot ' +
    a.status +
    '"></i>' +
    a.status +
    '</span>'
  )
}
function validate(data) {
  if (!Array.isArray(data) || !data.length)
    throw new Error('The roster must contain at least one agent.')
  const ids = new Set()
  for (const a of data) {
    if (
      !a ||
      !['id', 'name', 'role', 'department', 'currentTask'].every(
        (k) => typeof a[k] === 'string' && a[k].trim(),
      ) ||
      !statuses.includes(a.status) ||
      (a.meetingId != null && typeof a.meetingId !== 'string') ||
      ids.has(a.id)
    )
      throw new Error(
        'Check the agent fields and unique IDs in data/agents.json.',
      )
    ids.add(a.id)
  }
  return data
}
function currentRoom(id) {
  return coffee && office?.runnerId === id
    ? 'Coffee run'
    : locations.get(id).room
}
function showOccupancy() {
  const roomCounts = new Map()
  for (const agent of agents) {
    const name = currentRoom(agent.id)
    roomCounts.set(name, (roomCounts.get(name) || 0) + 1)
  }
  const phrases = {
    Desk: 'at desks',
    'Break room': 'in break room',
    'Conference room': 'in conference',
    'Coffee run': 'on coffee run',
  }
  $('desks').textContent = [...roomCounts]
    .map(([name, n]) => n + ' ' + phrases[name])
    .join(' · ')
}
function showDetails(id) {
  const a = agents.find((agent) => agent.id === id)
  if (!a) return
  selected = id
  const place = locations.get(id)
  $('detail-content').innerHTML =
    '<div class="detail-top"><p class="overline">AGENT PROFILE</p><button class="icon-btn" id="close" aria-label="Close agent profile"><i data-icon="close"></i></button></div>' +
    avatar(a, 'detail-avatar') +
    '<h2 id="detail-name">' +
    escape(a.name) +
    '</h2><p class="detail-role">' +
    escape(a.role) +
    '</p><div class="detail-status">' +
    statusPill(a) +
    '</div>' +
    '<div class="detail-block"><p class="overline">DEPARTMENT</p>' +
    escape(a.department) +
    '</div><div class="detail-block"><p class="overline">LOCATION</p>' +
    escape(currentRoom(id)) +
    '</div>' +
    (place.meeting
      ? '<div class="detail-block"><p class="overline">MEETING</p>' +
        escape(place.meeting) +
        '<br>' +
        agents
          .filter(
            (other) =>
              other.id !== id &&
              locations.get(other.id).meeting === place.meeting,
          )
          .map((other) => escape(other.name))
          .join(', ') +
        '</div>'
      : '') +
    '<div class="detail-block"><p class="overline">CURRENT TASK</p>' +
    escape(a.currentTask) +
    '</div>' +
    (office ? '<button class="primary" id="find-desk">Find agent</button>' : '')
  icons($('details'))
  $('close').onclick = () => $('details').close()
  if ($('find-desk'))
    $('find-desk').onclick = () => {
      $('details').close()
      switchTab('floor')
      office.focus(selected)
    }
  $('details').showModal()
}
function renderDirectory() {
  const query = $('search').value.trim().toLowerCase()
  const filtered = agents.filter(
    (a) =>
      (!$('department').value || a.department === $('department').value) &&
      (!$('status').value || a.status === $('status').value) &&
      (a.name + ' ' + a.role + ' ' + a.department)
        .toLowerCase()
        .includes(query),
  )
  $('results').innerHTML =
    filtered
      .map(
        (a) =>
          '<button class="agent-card" data-agent="' +
          escape(a.id) +
          '"><span class="card-top">' +
          avatar(a) +
          statusPill(a) +
          '</span><h2>' +
          escape(a.name) +
          '</h2><p>' +
          escape(a.department) +
          '</p></button>',
      )
      .join('') || '<p class="empty">No agents match your filters.</p>'
}
function switchTab(view) {
  tab = view
  const isFloor = tab === 'floor'
  $('floor').hidden = !isFloor
  $('directory').hidden = isFloor
  $('eyebrow').textContent = isFloor ? 'WORKSPACE OVERVIEW' : 'TEAM WORKSPACE'
  $('title').innerHTML = isFloor
    ? 'The bullpen<span>.</span>'
    : 'Agent directory<span>.</span>'
  $('subtitle').textContent = isFloor
    ? agents.length +
      ' agents across ' +
      new Set(agents.map((a) => a.department)).size +
      ' departments.'
    : 'Find a teammate and see what’s on their desk.'
  for (const [id, isCurrent] of [
    ['floor-tab', isFloor],
    ['team-tab', !isFloor],
  ]) {
    $(id).classList.toggle('selected', isCurrent)
    $(id).setAttribute('aria-pressed', String(isCurrent))
  }
  if (!isFloor) renderDirectory()
}
function toggleExpanded() {
  const expanded = $('viewport').classList.toggle('expanded')
  $('expand').setAttribute(
    'aria-label',
    expanded ? 'Exit expanded floor view' : 'Expand floor view',
  )
  $('expand').title = $('expand').getAttribute('aria-label')
  document.body.style.overflow = expanded ? 'hidden' : ''
}
function setup() {
  $('counts').innerHTML = statuses
    .map(
      (s) =>
        '<span class="count"><i class="dot ' +
        s +
        '"></i><b>' +
        agents.filter((a) => a.status === s).length +
        '</b>' +
        s[0].toUpperCase() +
        s.slice(1) +
        '</span>',
    )
    .join('')
  for (const dept of new Set(agents.map((a) => a.department)))
    $('department').add(new Option(dept, dept))
  $('active-agents').innerHTML =
    agents
      .filter((a) => a.status === 'working')
      .map(
        (a) =>
          '<button class="agent-chip" data-agent="' +
          escape(a.id) +
          '">' +
          avatar(a) +
          '<span class="chip-copy"><strong>' +
          escape(a.name) +
          '</strong><small>' +
          escape(a.department) +
          '</small></span><i data-icon="inspect"></i></button>',
      )
      .join('') || '<span class="empty">No agents are working.</span>'
  showOccupancy()
  icons()
  switchTab('floor')
  $('floor-tab').onclick = () => switchTab('floor')
  $('team-tab').onclick = () => switchTab('directory')
  for (const id of ['search', 'department', 'status'])
    $(id).addEventListener('input', renderDirectory)
  document.addEventListener('click', (e) => {
    const row = e.target.closest('[data-agent]')
    if (row) showDetails(row.dataset.agent)
  })
  $('details').addEventListener('click', (e) => {
    if (e.target !== $('details')) return
    const r = $('details').getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right) $('details').close()
  })
  $('expand').onclick = toggleExpanded
  document.addEventListener('keydown', (e) => {
    if (
      e.key === 'Escape' &&
      !$('details').open &&
      $('viewport').classList.contains('expanded')
    )
      toggleExpanded()
  })
  $('zoom-in').onclick = () => office?.zoom(1.22)
  $('zoom-out').onclick = () => office?.zoom(1 / 1.22)
  $('reset').onclick = () => office?.reset()
  $('room-view').onchange = (event) => {
    office?.viewRoom(event.target.value)
    event.target.value = ''
  }
  $('coffee').onclick = () => {
    if (office) {
      coffee = !coffee
      office.coffee(coffee)
      $('coffee').setAttribute('aria-checked', coffee)
      $('follow-runner').hidden = !coffee
      showOccupancy()
    }
  }
  $('follow-runner').onclick = () =>
    office?.follow($('follow-runner').getAttribute('aria-pressed') !== 'true')
}
async function start() {
  const buttons = ['coffee', 'zoom-in', 'zoom-out', 'reset', 'room-view']
  buttons.forEach((id) => ($(id).disabled = true))
  try {
    const response = await fetch(import.meta.env.BASE_URL + 'data/agents.json')
    if (!response.ok) throw new Error('The agent roster could not be loaded.')
    agents = validate(await response.json())
    locations = assignLocations(agents)
    setup()
    const { createOffice } = await import('./office.js')
    office = await createOffice(agents, locations, showDetails, (following) => {
      $('follow-runner').setAttribute('aria-pressed', String(following))
    })
    buttons.forEach((id) => ($(id).disabled = false))
    $('coffee').disabled = !office.canRunCoffee
    $('load').hidden = true
  } catch (error) {
    console.error(error)
    $('load').textContent = agents.length
      ? 'The floor could not open. Check WebGL and the model files. The directory is available.'
      : error.message
  }
}
start()
