import * as THREE from 'three'
import { box, cylinder, label, texture } from './geometry.js'
import { booths } from './locations.js'

export function buildBreakRoom(p, lib) {
  const tiles = texture(128, 128, (c) => {
    c.fillStyle = '#d4d0af'
    c.fillRect(0, 0, 128, 128)
    c.fillStyle = '#bcc7af'
    c.fillRect(0, 0, 64, 64)
    c.fillRect(64, 64, 64, 64)
  })
  tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping
  tiles.repeat.set(9, 7)
  const tile = new THREE.MeshStandardMaterial({ map: tiles, roughness: 0.87 })
  box(p, 18.14, 0.044, 2.49, 13.72, 0.032, 10.46, tile)
  box(p, 21.55, 0.044, -5.16, 6.9, 0.032, 4.8, tile)
  // Four upholstered booths, each with six real seats and a shared table.
  for (const [i, booth] of booths.entries()) {
    const { x, z } = booth
    const fabric = ['#628979', '#bb825f', '#b48c60', '#69888b'][i]
    for (const side of [-1, 1]) {
      const center = z + side * 1.05
      box(p, x, 0.3, center, 4.54, 0.46, 0.83, '#745b47')
      box(p, x, 0.56, center, 4.55, 0.2, 0.84, fabric)
      box(p, x, 0.87, center + side * 0.4, 4.57, 0.8, 0.18, fabric)
      for (const dx of [-0.74, 0.74])
        box(p, x + dx, 0.663, center, 0.025, 0.01, 0.67, '#aaa58c')
    }
    box(p, x, 0.89, z, 3.85, 0.13, 1.0, '#bd9974')
    for (const side of [-1, 1]) {
      cylinder(p, x + side * 1.22, 0.45, z, 0.1, 0.16, 0.83, '#42594e')
      lib.place('mug', p, x + side * 1.33, 0.96, z + side * 0.19, {
        height: 0.22,
        angle: side,
      })
    }
    lib.place('succulent', p, x, 0.96, z, { height: 0.44 })
    box(p, x + 0.64, 0.977, z - 0.04, 0.52, 0.04, 0.34, '#e6dfc6').rotation.y =
      0.15
  }
  // Espresso counter, cup shelf, and two-door refrigerator at the kitchen end.
  box(p, 21.76, 1.85, -7.41, 6.25, 3.24, 0.18, '#d1a47d')
  label(p, 21.5, 2.75, -7.29, 4.85, 1.02, 'Break room', {
    bg: '#704c3e',
    fg: '#fff1d2',
    serif: true,
    border: true,
  })
  box(p, 20.9, 0.62, -6.86, 4.68, 1.12, 1.0, '#577367')
  box(p, 20.9, 1.21, -6.83, 4.82, 0.15, 1.14, '#e1d1b6')
  for (const x of [19.1, 20.0, 20.9, 21.8, 22.7]) {
    box(p, x, 0.64, -6.337, 0.82, 0.87, 0.045, '#708c7b')
    box(p, x + 0.25, 0.92, -6.29, 0.16, 0.045, 0.05, '#ceb680')
  }
  box(p, 20.0, 1.62, -6.87, 1.02, 0.67, 0.68, '#3d504b')
  box(p, 20.0, 1.77, -6.48, 0.82, 0.26, 0.12, '#c8c3ad')
  box(p, 20.0, 1.46, -6.44, 0.1, 0.22, 0.12, '#6e7772')
  lib.place('mug', p, 20.0, 1.29, -6.42, { height: 0.21 })
  box(p, 22.26, 1.83, -7.14, 1.55, 0.09, 0.48, '#947253')
  for (const x of [21.82, 22.24, 22.65])
    lib.place('mug', p, x, 1.88, -7.12, { height: 0.24 })
  box(p, 24.0, 1.29, -6.87, 1.28, 2.46, 1.1, '#c2ccbd')
  box(p, 24.0, 1.61, -6.307, 1.27, 0.032, 0.02, '#68776d')
  for (const y of [1.32, 1.88])
    box(p, 23.58, y, -6.27, 0.065, 0.33, 0.08, '#59655e')
  for (const [x, z] of [
    [24.0, 6.77],
    [18.0, 7.05],
    [24.04, -2.38],
  ])
    lib.place('plant', p, x, 0.065, z, { height: 1.45 })
  // A waist-high planter leaves the entrance from the bullpen's cross-aisle open.
  box(p, 11.36, 0.4, 0.38, 0.48, 0.72, 3.57, '#836b50')
  for (const z of [-0.77, 0.31, 1.4])
    lib.place('succulent', p, 11.36, 0.75, z, { height: 0.7 })
  label(p, 18.24, 0.48, 7.5, 2.64, 0.4, 'BREAK ROOM', {
    bg: '#704c3e',
    fg: '#ffefd0',
  })
  box(p, 18.24, 0.47, 7.45, 2.72, 0.47, 0.08, '#9b784e')
  for (const x of [17.35, 19.13])
    box(p, x, 0.19, 7.45, 0.08, 0.34, 0.08, '#796045')
}
