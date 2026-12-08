import * as THREE from 'three'
import { box, cylinder, label, texture } from './geometry.js'
import { characters } from './models.js'

const zones = [
  { dept: 'Executive', x: -7.2, z: -4.7, cols: 1, w: 3.1, raised: 0.42 },
  { dept: 'Sales', x: -8.55, z: -0.18, cols: 2, dx: 2.65, dz: 2.82 },
  {
    dept: 'SleuthLeads News Desk',
    x: -2.57,
    z: -5.03,
    cols: 3,
    dx: 2.45,
    dz: 2.69,
  },
  { dept: 'Finance', x: 5.1, z: 0.4, cols: 3, dx: 2.45 },
  ...['Customer Service', 'Pricing', 'Legal', 'Security', 'Marketing'].map(
    (dept, i) => ({ dept, x: -8.0 + 4 * i, z: 5.8, cols: 1 }),
  ),
]
const swatches = [
  '#e3bc79',
  '#99ad91',
  '#c49273',
  '#88a9aa',
  '#ceaf78',
  '#829985',
]
const off = new THREE.MeshStandardMaterial({
  color: '#16272b',
  roughness: 0.38,
})
function activeDisplay(task) {
  const map = texture(512, 320, (c, w, h) => {
    c.fillStyle = '#77ae9c'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#173e33'
    c.fillRect(22, 25, 10, 10)
    c.font = 'bold 23px Arial'
    c.fillText('WORKING', 44, 39)
    c.fillStyle = '#c9e2c6'
    c.fillRect(23, 63, 464, 2)
    c.font = '29px Arial'
    c.fillStyle = '#14392f'
    let line = '',
      y = 118
    for (const word of task.split(/\s+/)) {
      if (c.measureText(line + word).width > w - 46 && line) {
        c.fillText(line, 23, y)
        y += 39
        line = ''
      }
      line += word + ' '
    }
    c.fillText(line, 23, y)
  })
  return new THREE.MeshBasicMaterial({ map })
}
function pose(person, clip) {
  person.mixer.stopAllAction()
  const animation = THREE.AnimationClip.findByName(person.clips, clip)
  if (animation) person.mixer.clipAction(animation).play()
  person.mixer.update(0.001)
}
function makeStation(
  lib,
  furniture,
  movers,
  agent,
  x,
  z,
  y,
  width,
  index,
  zone,
) {
  const g = new THREE.Group()
  g.position.set(x, y, z)
  furniture.add(g)
  const deskHeight = 1.03,
    boss = zone.dept === 'Executive'
  let direction = -0.1
  if (zone.dept === 'Sales') direction = x < -7 ? 0.96 : -0.74
  if (zone.dept === 'Finance') direction = -0.52
  if (zone.dept === 'SleuthLeads News Desk') direction = z < -4 ? 0.48 : -0.66
  if (boss) direction = 0.13
  g.rotation.y = direction
  lib.place('desk', g, 0, 0, 0, { width, height: deskHeight, depth: 1.04 })
  // A shallow front fascia makes the nameplate readable from either aisle.
  box(g, 0, 0.82, 0.472, width - 0.13, 0.34, 0.1, boss ? '#49644e' : '#657d6a')
  label(g, 0, 0.83, 0.526, Math.min(1.87, width - 0.3), 0.225, agent.name, {
    bg: '#ecdfc3',
    fg: '#2b382f',
  })
  lib.place('chair', g, 0, 0.02, -0.91, { height: 1.46, angle: 0.04 })
  const monitorX = -width * 0.235
  lib.place('monitor', g, monitorX, deskHeight, -0.22, {
    height: 0.74,
    angle: 1.35,
    screen: agent.status === 'working' ? activeDisplay(agent.currentTask) : off,
  })
  lib.place('keyboard', g, 0.02, deskHeight + 0.012, -0.26, {
    width: 0.56,
    angle: Math.PI - 0.03,
  })
  const mug = lib.place('mug', g, 0.47, deskHeight + 0.009, 0.06, {
    height: boss ? 0.32 : 0.23,
    angle: 1.0,
  })
  if (boss) {
    const porcelain = new THREE.MeshStandardMaterial({
      color: '#fff1d5',
      roughness: 0.48,
    })
    mug.object.traverse((n) => {
      if (n.isMesh) n.material = porcelain
    })
    label(g, 0.49, deskHeight + 0.16, 0.249, 0.25, 0.17, ['Chief', 'of Bots'], {
      bg: '#fcf0d2',
      fg: '#263b30',
      angle: 0.14,
    })
  }
  if (agent.status === 'paused') {
    box(g, 0.31, deskHeight + 0.105, 0.35, 0.55, 0.2, 0.05, '#755b40')
    label(g, 0.31, deskHeight + 0.105, 0.38, 0.53, 0.17, 'Paused', {
      bg: '#ebd5a4',
      fg: '#4e4132',
    })
  }
  if (index % 3 === 0)
    lib.place('plant', g, width * 0.39, deskHeight, -0.12, {
      height: boss ? 0.67 : 0.45,
    })
  else {
    for (let i = 0; i < 2; i++)
      box(
        g,
        width * 0.35,
        deskHeight + 0.035 + i * 0.052,
        0.1,
        0.32,
        0.047,
        0.27,
        i ? '#ded8be' : swatches[index % swatches.length],
      ).rotation.y = i * 0.13
  }
  const origin = new THREE.Vector3(
    -0.9 * Math.sin(direction) + x,
    y + 0.72,
    -0.9 * Math.cos(direction) + z,
  )
  const instance = lib.place(
    characters[index % characters.length],
    movers,
    origin.x,
    origin.y,
    origin.z,
    { height: 1.68, angle: direction },
  )
  const person = {
    ...instance,
    mixer: new THREE.AnimationMixer(instance.object),
    agent,
    origin,
    direction,
    phase: index * 0.83,
  }
  person.anchor.name = 'agent-' + agent.id
  pose(person, 'sit')
  const bone = (name) => instance.object.getObjectByName(name)
  person.arms = [bone('arm-left'), bone('arm-right')]
  person.torso = bone('torso')
  if (person.torso && agent.status === 'idle') person.torso.rotation.x = -0.24
  // The cup follows the hand bone throughout the optional walking cycle.
  const hand = person.arms[1]
  if (hand) {
    const scale = person.anchor.scale.x
    person.cup = lib.place('mug', hand, -0.025, -0.105, 0.04, {
      height: 0.24 / scale,
      angle: 0.6,
    }).anchor
    person.cup.visible = false
  }
  const proxy = new THREE.Mesh(
    new THREE.BoxGeometry(width, 2.25, 1.95),
    new THREE.MeshBasicMaterial({ visible: false }),
  )
  proxy.position.set(x, y + 1.125, z - 0.32)
  proxy.userData.id = agent.id
  proxy.rotation.y = direction
  const actorProxy = new THREE.Mesh(
    new THREE.BoxGeometry(0.85, 1.4, 0.8),
    proxy.material,
  )
  actorProxy.userData.id = agent.id
  person.actorProxy = actorProxy
  return { person, proxy, actorProxy }
}
export function installTeam(lib, furniture, movers, agents) {
  const people = [],
    proxies = [],
    counts = new Map(),
    groups = new Set()
  for (const [i, a] of agents.entries()) {
    const zone = zones.find((area) => area.dept === a.department)
    if (!zone)
      throw new Error(
        'Add a floor zone for ' + a.department + ' in src/team.js.',
      )
    const index = counts.get(zone.dept) || 0
    counts.set(zone.dept, index + 1)
    const x = zone.x + (index % zone.cols) * (zone.dx || 2.5),
      z = zone.z + Math.floor(index / zone.cols) * (zone.dz || 2.7)
    const { person, proxy, actorProxy } = makeStation(
      lib,
      furniture,
      movers,
      a,
      x,
      z,
      zone.raised || 0.035,
      zone.w || 2.14,
      i,
      zone,
    )
    people.push(person)
    proxies.push(proxy, actorProxy)
    if (!groups.has(zone.dept) && !zone.raised) {
      groups.add(zone.dept)
      const big = zone.cols > 1,
        signX = x + (big ? ((zone.cols - 1) * (zone.dx || 2.5)) / 2 : 0)
      const rows = Math.ceil(
        agents.filter((agent) => agent.department === zone.dept).length /
          zone.cols,
      )
      const signZ = z + (rows - 1) * (zone.dz || 2.7) + 0.83
      const width = big ? 2.15 : 1.53
      cylinder(furniture, signX, 0.26, signZ, 0.055, 0.075, 0.44, '#896c46')
      box(furniture, signX, 0.5, signZ, width, 0.32, 0.065, '#7d684e')
      label(
        furniture,
        signX,
        0.5,
        signZ + 0.035,
        width - 0.04,
        0.28,
        zone.dept === 'SleuthLeads News Desk'
          ? 'SLEUTHLEADS NEWS DESK'
          : zone.dept.toUpperCase(),
        { bg: '#385142' },
      )
    }
  }
  proxies.forEach((p) => movers.add(p))
  // Prefer a desk beside the front cross-aisle, independent of the agent name.
  const crossAisle = new THREE.Vector3(8, 0.75, 4.9)
  const runner = [...people].sort(
    (a, b) =>
      a.origin.distanceToSquared(crossAisle) -
      b.origin.distanceToSquared(crossAisle),
  )[0]
  let coffee = false,
    elapsed = 0,
    path = [],
    lengths = [],
    total = 0
  function setCoffee(value) {
    if (!runner) return
    coffee = value
    elapsed = 0
    if (runner.cup) runner.cup.visible = value
    pose(runner, value ? 'walk' : 'sit')
    runner.anchor.position.copy(runner.origin)
    runner.anchor.rotation.y = runner.direction
    if (!value && runner.agent.status === 'idle' && runner.torso)
      runner.torso.rotation.x = -0.24
    const { x, z } = runner.origin
    path = [
      [x, z],
      [x, 3.83],
      [-4.32, 3.83],
      [-4.32, 0.92],
      [-4.32, 3.83],
      [x, 3.83],
      [x, z],
    ]
    lengths = path
      .slice(1)
      .map(([px, pz], i) => Math.hypot(px - path[i][0], pz - path[i][1]))
    total = lengths.reduce((a, b) => a + b, 0)
  }
  function update(dt, time, reduced) {
    for (const p of people) {
      if (coffee && p === runner) {
        elapsed += dt * 1.38
        let distance = elapsed % total,
          seg = 0
        while (seg < lengths.length - 1 && distance > lengths[seg])
          distance -= lengths[seg++]
        const [sx, sz] = path[seg],
          [ex, ez] = path[seg + 1],
          fraction = distance / (lengths[seg] || 1)
        p.anchor.position.set(
          sx + (ex - sx) * fraction,
          0.04,
          sz + (ez - sz) * fraction,
        )
        p.anchor.rotation.y = Math.atan2(ex - sx, ez - sz)
        p.mixer.update(dt * 1.15)
        if (p.arms[1]) p.arms[1].rotation.x = -0.85
      } else if (p.agent.status === 'working' && !reduced) {
        for (let i = 0; i < 2; i++)
          if (p.arms[i])
            p.arms[i].rotation.x =
              -0.82 + Math.sin(time * 9 + p.phase + i * 2.6) * 0.14
        if (p.torso) p.torso.rotation.z = Math.sin(time * 1.7 + p.phase) * 0.018
      }
      p.actorProxy.position.copy(p.anchor.position)
      p.actorProxy.position.y += 0.73
      p.actorProxy.updateMatrixWorld()
    }
  }
  return { people, proxies, setCoffee, update }
}
