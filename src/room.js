import * as THREE from 'three'
import { box, cylinder, label, mat, texture, seeded } from './geometry.js'
import { wingWidth, conferenceSeats } from './locations.js'
import { buildBreakRoom } from './breakRoom.js'

const oak = '#aa8158',
  walnut = '#614435',
  trim = '#435a49',
  cream = '#f2dfb4'
const rand = seeded(4491)
const woodMap = texture(1024, 1024, (c, w, h) => {
  const palette = [
    '#c69e72',
    '#d2ab7d',
    '#cda477',
    '#d7b386',
    '#c39b70',
    '#d3ad81',
  ]
  for (let row = 0; row < 24; row++) {
    const y = (row * h) / 24
    let x = (-(row % 3) * w) / 7
    while (x < w) {
      const length = w * (0.23 + rand() * 0.16),
        height = h / 24
      c.fillStyle = palette[Math.floor(rand() * palette.length)]
      c.fillRect(x, y, length, height)
      c.strokeStyle = '#ac8964'
      c.lineWidth = 2
      c.strokeRect(x, y, length, height)
      c.save()
      c.beginPath()
      c.rect(x, y, length, height)
      c.clip()
      for (let l = 0; l < 16; l++) {
        const yy = y + rand() * height,
          xx = x + rand() * length
        c.strokeStyle = rand() > 0.5 ? '#88613b26' : '#f9deaf51'
        c.lineWidth = 0.7 + rand()
        c.beginPath()
        c.moveTo(xx, yy)
        c.quadraticCurveTo(xx + 23, yy - 2, xx + 40 + rand() * 130, yy)
        c.stroke()
      }
      c.restore()
      x += length
    }
  }
})
function rug(p, x, z, w, d, color, edge, y = 0.02) {
  box(p, x, y, z, w, 0.025, d, edge)
  box(p, x, y + 0.016, z, w - 0.13, 0.013, d - 0.13, color)
  for (const sign of [-1, 1]) {
    box(
      p,
      x,
      y + 0.026,
      z + sign * (d / 2 - 0.17),
      w - 0.35,
      0.009,
      0.025,
      edge,
    )
    box(
      p,
      x + sign * (w / 2 - 0.17),
      y + 0.026,
      z,
      0.025,
      0.009,
      d - 0.35,
      edge,
    )
  }
}

const vista = new THREE.MeshBasicMaterial({
  map: texture(768, 384, (c, w, h) => {
    const sky = c.createLinearGradient(0, 0, 0, h)
    sky.addColorStop(0, '#b1c4b7')
    sky.addColorStop(0.38, '#edcc9c')
    sky.addColorStop(1, '#f7ce89')
    c.fillStyle = sky
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#ffe6ac'
    c.beginPath()
    c.arc(519, 166, 39, 0, Math.PI * 2)
    c.fill()
    for (let layer = 0; layer < 3; layer++) {
      c.fillStyle = ['#c3c4a7', '#a4b49b', '#829885'][layer]
      c.beginPath()
      c.moveTo(0, h)
      for (let x = -10; x <= w + 30; x += 12)
        c.lineTo(
          x,
          h * (0.68 + layer * 0.1) +
            Math.sin(x / 66 + layer * 2) * 17 +
            Math.sin(x / 29) * 4,
        )
      c.lineTo(w, h)
      c.fill()
    }
  }),
})
function windows(group, x, y, z, width, height, angle = 0) {
  const g = new THREE.Group()
  g.position.set(x, y, z)
  g.rotation.y = angle
  group.add(g)
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(width, height), vista)
  g.add(sky)
  for (const s of [-1, 1]) {
    box(g, (s * width) / 2, 0, 0.07, 0.11, height + 0.15, 0.16, walnut)
    box(g, 0, (s * height) / 2, 0.07, width + 0.14, 0.11, 0.18, walnut)
  }
  for (let i = 1; i < 4; i++)
    box(g, -width / 2 + (i * width) / 4, 0, 0.08, 0.068, height, 0.12, walnut)
  box(g, 0, height * 0.16, 0.09, width, 0.06, 0.1, walnut)
  box(g, 0, -height / 2 - 0.05, 0.15, width + 0.42, 0.13, 0.44, oak)
}
function whiteboard(p) {
  box(p, 8.15, 2.53, -7.4, 4.38, 1.83, 0.12, walnut)
  const t = texture(800, 350, (c, w, h) => {
    c.fillStyle = '#f3eedf'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#304d40'
    c.font = 'bold 37px Georgia'
    c.fillText('The weekly plan', 36, 62)
    c.fillStyle = '#acb5a0'
    c.fillRect(34, 84, 725, 3)
    for (let i = 0; i < 3; i++) {
      c.fillStyle = ['#f1c76d', '#deb39c', '#bfceb2'][i]
      c.fillRect(45 + i * 143, 120, 100, 77)
      c.fillStyle = '#677569'
      c.fillRect(58 + i * 143, 144, 53, 4)
      c.fillRect(58 + i * 143, 157, 66, 4)
    }
    c.strokeStyle = '#76917c'
    c.lineWidth = 6
    c.beginPath()
    c.moveTo(475, 248)
    c.lineTo(534, 199)
    c.lineTo(578, 218)
    c.lineTo(644, 145)
    c.lineTo(709, 132)
    c.stroke()
    c.font = '23px Arial'
    c.fillText('Brief', 50, 265)
    c.fillText('Review', 193, 265)
    c.fillText('Publish', 336, 265)
  })
  box(
    p,
    8.15,
    2.53,
    -7.315,
    4.15,
    1.62,
    0.03,
    new THREE.MeshStandardMaterial({ map: t }),
  )
  box(p, 8.15, 1.58, -7.2, 3.6, 0.08, 0.3, trim)
}
function books(parent, x, y, z, n) {
  const colors = [
    '#c27553',
    '#e5cf95',
    '#48665b',
    '#899683',
    '#dca858',
    '#536571',
  ]
  for (let i = 0; i < n; i++) {
    const height = 0.24 + rand() * 0.26
    box(
      parent,
      x + i * 0.16,
      y + height / 2,
      z,
      0.12,
      height,
      0.26,
      colors[Math.floor(rand() * colors.length)],
    )
    box(
      parent,
      x + i * 0.16,
      y + height * 0.72,
      z + 0.133,
      0.095,
      0.025,
      0.008,
      '#e5d9bb',
    )
  }
}
function bookshelf(p, lib, x, z, h) {
  lib.place('shelf', p, x, 0, z, { height: h, width: 1.33, depth: 0.52 })
  for (let i = 0; i < 3; i++)
    books(p, x - 0.44, 0.08 + i * (h / 3.08), z + 0.01, 5)
}
function readingLamp(p, x, y, z) {
  cylinder(p, x, y + 0.025, z, 0.16, 0.19, 0.05, walnut)
  cylinder(p, x, y + 0.25, z, 0.032, 0.032, 0.46, '#997844')
  cylinder(p, x, y + 0.57, z, 0.15, 0.28, 0.28, '#eac794')
}
function plant(p, lib, x, y, z, h) {
  if (h < 0.8) {
    lib.place(rand() > 0.5 ? 'evergreen' : 'succulent', p, x, y, z, {
      height: h,
      angle: rand() * Math.PI * 2,
    })
    return
  }
  lib.place('plant', p, x, y, z, {
    height: h * 0.78,
    angle: rand() * Math.PI * 2,
  })
  // Folded leaf blades catch both window light and shadow around the CC0 planter.
  const shades = ['#50794b', '#6d9354', '#466e4c', '#88a95f']
  for (let i = 0; i < 11; i++) {
    const a = i * 2.399,
      extent = h * (0.28 + 0.18 * rand()),
      height = h * (0.55 + 0.36 * rand())
    const base = new THREE.Vector3(x, y + h * 0.36, z)
    const shoulder = new THREE.Vector3(
      x + Math.cos(a) * extent * 0.42,
      y + height,
      z + Math.sin(a) * extent * 0.42,
    )
    const tip = new THREE.Vector3(
      x + Math.cos(a) * extent,
      y + height - h * (0.06 + 0.19 * rand()),
      z + Math.sin(a) * extent,
    )
    const side = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)).multiplyScalar(
      extent * 0.22,
    )
    const left = shoulder.clone().add(side),
      right = shoulder.clone().sub(side)
    const spine = shoulder.clone()
    spine.y += h * 0.055
    const geom = new THREE.BufferGeometry()
    geom.setFromPoints([
      base,
      left,
      spine,
      base,
      spine,
      right,
      spine,
      left,
      tip,
      spine,
      tip,
      right,
    ])
    geom.computeVertexNormals()
    const leafMat = mat(shades[i % 4])
    leafMat.side = THREE.DoubleSide
    const blade = new THREE.Mesh(geom, leafMat)
    blade.castShadow = blade.receiveShadow = true
    p.add(blade)
  }
}
export function makeRoom(p, lib, agents) {
  // The plinth and cutaway walls keep all workstations visible from the home view.
  const center = wingWidth / 2
  box(p, center, -0.32, 0, 22.8 + wingWidth, 0.54, 15.9, trim)
  box(p, center, -0.12, 0, 22.64 + wingWidth, 0.26, 15.74, walnut)
  box(
    p,
    center,
    -0.012,
    0,
    22.45 + wingWidth,
    0.075,
    15.55,
    new THREE.MeshStandardMaterial({ map: woodMap, roughness: 0.88 }),
  )
  box(p, center, 2.05, -7.68, 22.62 + wingWidth, 4.1, 0.24, '#e7d6b5')
  box(p, -11.2, 1.95, -1.5, 0.26, 3.9, 12.45, '#e7d9b9')
  box(p, center, 0.45, -7.48, 22.5 + wingWidth, 0.83, 0.12, '#849783')
  box(p, -11.03, 0.45, -1.5, 0.1, 0.83, 12.35, '#849783')
  box(p, center, 0.92, -7.44, 22.5 + wingWidth, 0.1, 0.15, cream)
  box(p, -11.0, 0.92, -1.5, 0.14, 0.1, 12.35, cream)
  box(p, center, 4.1, -7.66, 22.77 + wingWidth, 0.12, 0.39, oak)
  windows(p, 14.26, 2.4, -7.49, 6.22, 2.05)
  buildBreakRoom(p, lib)
  box(p, -11.2, 3.91, -1.5, 0.39, 0.12, 12.53, oak)
  windows(p, -11.045, 2.34, -4.02, 5.7, 2.16, Math.PI / 2)
  windows(p, -11.045, 2.34, 2.12, 5.69, 2.16, Math.PI / 2)
  // Low stacks beneath the windows, with varied spines and a reading lamp.
  const stacks = new THREE.Group()
  stacks.position.set(-10.63, 0.031, 0.64)
  stacks.rotation.y = Math.PI / 2
  p.add(stacks)
  for (let i = 0; i < 2; i++) bookshelf(stacks, lib, i * 1.35 - 0.67, 0, 0.99)
  readingLamp(stacks, -0.85, 1.02, 0)
  plant(stacks, lib, 0.55, 1.02, 0.01, 0.49)
  // Executive platform, an inset paneled wall, and a brass desk rail.
  box(p, -7.2, 0.18, -5.18, 7.2, 0.34, 4.65, '#8b6a45')
  box(p, -7.2, 0.365, -5.18, 7.2, 0.04, 4.65, '#c09b70')
  box(p, -7.2, 0.12, -2.59, 3.4, 0.22, 0.54, '#b18d66')
  box(p, -7.2, 2.18, -7.47, 7.37, 3.82, 0.19, '#425e4b')
  for (let i = 0; i < 23; i++)
    box(p, -10.66 + i * 0.317, 2.16, -7.35, 0.042, 3.64, 0.06, '#516e56')
  box(p, -7.2, 2.75, -7.19, 3.54, 1.05, 0.2, walnut)
  const executive = agents.find((agent) => agent.department === 'Executive')
  label(
    p,
    -7.2,
    2.75,
    -7.08,
    3.42,
    0.93,
    executive
      ? [executive.name.toUpperCase(), executive.role.toUpperCase()]
      : ['EXECUTIVE OFFICE'],
    { border: true },
  )
  for (let s of [-1, 1]) {
    const x = -7.2 + s * 2.87
    cylinder(p, x, 2.22, -7.04, 0.17, 0.21, 0.39, '#f5c67b')
    box(p, x, 2.22, -7.26, 0.17, 0.16, 0.36, walnut)
    plant(p, lib, x, 0.39, -5.85, 1.76)
  }
  rug(p, -7.2, -4.94, 4.6, 2.4, '#72826b', '#a8ac88', 0.405)
  // Editorial wall with the office's original wordmark and motto.
  box(p, -0.78, 2.6, -7.39, 5.9, 2.11, 0.17, '#ad8153')
  label(p, -0.78, 2.6, -7.29, 5.71, 1.95, 'Paperlight', {
    bg: '#274a3c',
    fg: '#f9ead0',
    serif: true,
    border: true,
  })
  box(p, 3.38, 2.43, -7.39, 1.93, 2.5, 0.16, walnut)
  label(
    p,
    3.38,
    2.43,
    -7.29,
    1.75,
    2.34,
    ['Great Agents', 'Build Great', 'Things'],
    { bg: '#f6e8c9', fg: '#38513c', serif: true },
  )
  bookshelf(p, lib, 1.98, -6.97, 1.7)
  rug(p, -0.14, -4.21, 7.43, 5.62, '#9aa38b', '#b7b99a', 0.026)
  rug(p, -7.23, 1.06, 5.59, 5.42, '#96a399', '#b8baa2', 0.026)
  rug(p, 7.54, 0.17, 7.56, 2.84, '#ad9f83', '#c2b398', 0.026)
  // Conference room half-height glass retains sightlines into the back corner.
  rug(p, 11.63, -5.15, 13.12, 4.26, '#9eaa91', '#829880')
  box(p, 11.63, 1.01, -5.12, 12.13, 0.18, 1.48, oak)
  for (const x of [6.7, 10.0, 13.4, 16.6])
    box(p, x, 0.53, -5.12, 0.25, 0.9, 0.9, trim)
  for (const seat of conferenceSeats)
    lib.place('chair', p, seat.x, 0.055, seat.z, {
      height: 1.46,
      angle: seat.angle,
    })
  for (const x of [7.65, 12.12, 15.88]) plant(p, lib, x, 1.11, -5.12, 0.44)
  whiteboard(p)
  // The overhead beam and dome lights define the conference-room ceiling
  // without placing a roof between the desks and the orbit camera.
  for (const x of [6.55, 10.1, 13.65, 17.2]) {
    box(p, x, 3.91, -6.36, 0.082, 0.1, 2.22, '#796a50')
    cylinder(p, x, 3.57, -5.28, 0.019, 0.019, 0.62, trim)
    cylinder(p, x, 3.18, -5.28, 0.085, 0.35, 0.25, '#536c59')
    cylinder(p, x, 3.047, -5.28, 0.32, 0.32, 0.018, '#ffe7a4')
  }
  const glass = new THREE.MeshStandardMaterial({
    color: '#b4d4bb',
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
    roughness: 0.3,
  })
  for (const [x, z, w, d] of [
    [5.01, -5.12, 0.045, 4.7],
    [9.08, -2.81, 4.15, 0.045],
    [14.75, -2.81, 6.97, 0.045],
    [18.22, -5.12, 0.045, 4.7],
  ]) {
    const panel = box(p, x, 1.11, z, w, 2.15, d, glass)
    panel.castShadow = false
    box(p, x, 2.2, z, Math.max(w, 0.09), 0.075, Math.max(d, 0.09), trim)
    box(p, x, 0.12, z, Math.max(w, 0.1), 0.13, Math.max(d, 0.1), trim)
    for (const s of [-1, 1])
      box(
        p,
        x + (w > 0.1 ? (s * w) / 2 : 0),
        1.1,
        z + (d > 0.1 ? (s * d) / 2 : 0),
        0.09,
        2.22,
        0.09,
        trim,
      )
  }
  label(p, 9.12, 1.65, -2.765, 1.49, 0.28, 'CONFERENCE', { bg: '#34513e' })
  // Architectural lights, desk-side greenery, and floor details.
  for (const x of [-3.2, 1.65, 5.3, 10.73]) {
    box(p, x, 3.44, -7.23, 0.15, 0.24, 0.38, '#845d35')
    cylinder(p, x, 3.41, -7.03, 0.13, 0.23, 0.28, '#f6ca7f')
  }
  const flora = [
    [-10.05, 6.72, 1.85],
    [10.18, 6.77, 1.61],
    [10.48, -6.85, 1.45],
    [-3.49, -6.65, 1.46],
    [-10.01, -1.78, 1.53],
    [4.38, -2.1, 1.29],
    [10.45, 2.5, 1.54],
    [-3.26, 2.45, 1.27],
    [2.15, 3.48, 1.01],
  ]
  flora.forEach(([x, z, h]) => plant(p, lib, x, 0.031, z, h))
  // A small lounge provides a visual break between pods.
  rug(p, 1.15, 1.92, 4.3, 2.36, '#a4ab88', '#849177')
  box(p, 1.03, 0.4, 1.4, 2.12, 0.54, 0.91, '#b57c55')
  box(p, 1.03, 0.78, 0.99, 2.12, 0.73, 0.22, '#ba825c')
  for (const s of [-1, 1]) {
    box(p, 1.03 + s * 0.98, 0.63, 1.4, 0.19, 0.62, 0.93, '#b47a51')
    box(p, 1.03 + s * 0.45, 0.696, 1.43, 0.84, 0.13, 0.69, '#d09b6d')
  }
  cylinder(p, 1.04, 0.44, 2.62, 0.57, 0.57, 0.1, oak)
  cylinder(p, 1.04, 0.22, 2.62, 0.12, 0.2, 0.39, trim)
  lib.place('mug', p, 1.15, 0.495, 2.6, { height: 0.16 })
  box(p, 0.84, 0.515, 2.54, 0.34, 0.03, 0.27, '#687e70').rotation.y = 0.2
  // A short credenza beside the sofa keeps the central aisle clear.
  box(p, -0.61, 0.32, 1.38, 0.69, 0.58, 0.69, oak)
  readingLamp(p, -0.61, 0.61, 1.38)
}
