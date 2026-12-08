import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const materials = new Map()
const cube = new THREE.BoxGeometry()
export function mat(color) {
  if (!materials.has(color))
    materials.set(
      color,
      new THREE.MeshStandardMaterial({ color, roughness: 0.88 }),
    )
  return materials.get(color)
}
export function box(parent, x, y, z, w, h, d, color) {
  const o = new THREE.Mesh(cube, typeof color === 'object' ? color : mat(color))
  o.position.set(x, y, z)
  o.scale.set(w, h, d)
  o.castShadow = o.receiveShadow = true
  parent.add(o)
  return o
}
export function cylinder(
  parent,
  x,
  y,
  z,
  top,
  bottom,
  height,
  color,
  sides = 12,
) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(top, bottom, height, sides),
    mat(color),
  )
  mesh.position.set(x, y, z)
  mesh.castShadow = mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}
export function texture(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}
export function label(
  parent,
  x,
  y,
  z,
  w,
  h,
  lines,
  {
    bg = '#263f33',
    fg = '#f9efcf',
    serif = false,
    angle = 0,
    border = false,
  } = {},
) {
  const t = texture(
    768,
    Math.max(64, Math.round((768 * h) / w)),
    (c, cw, ch) => {
      c.fillStyle = bg
      c.fillRect(0, 0, cw, ch)
      if (border) {
        c.strokeStyle = fg
        c.lineWidth = 3
        c.strokeRect(10, 10, cw - 20, ch - 20)
      }
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillStyle = fg
      const rows = Array.isArray(lines) ? lines : [lines]
      rows.forEach((s, i) => {
        const fs = Math.floor((ch * 0.65) / rows.length)
        c.font =
          (serif ? 'bold ' : '600 ') +
          fs +
          'px ' +
          (serif ? 'Georgia' : 'Arial')
        c.fillText(
          s,
          cw / 2,
          ch / 2 + (i - (rows.length - 1) / 2) * fs * 1.15,
          cw * 0.91,
        )
      })
    },
  )
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({ map: t, roughness: 0.94 }),
  )
  mesh.position.set(x, y, z)
  mesh.rotation.y = angle
  parent.add(mesh)
  return mesh
}
export function seeded(seed = 12345) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
// Merge immobile geometry by shared material. Furniture keeps its source
// materials, while animated rigs, transparent glass and labels stay independent.
export function batchStatic(group) {
  group.updateWorldMatrix(true, true)
  const inverse = group.matrixWorld.clone().invert(),
    buckets = new Map()
  group.traverse((n) => {
    if (
      !n.isMesh ||
      n.isSkinnedMesh ||
      Array.isArray(n.material) ||
      n.material.transparent
    )
      return
    const key = n.material.uuid + Number(n.castShadow) + Number(n.receiveShadow)
    if (!buckets.has(key)) buckets.set(key, [])
    buckets.get(key).push(n)
  })
  for (const nodes of buckets.values()) {
    if (nodes.length < 2) continue
    const parts = nodes.map((n) => {
      const geom = n.geometry.index
        ? n.geometry.toNonIndexed()
        : n.geometry.clone()
      for (const attr of Object.keys(geom.attributes))
        if (!['position', 'normal', 'uv'].includes(attr))
          geom.deleteAttribute(attr)
      if (!geom.attributes.uv)
        geom.setAttribute(
          'uv',
          new THREE.Float32BufferAttribute(
            new Float32Array(geom.attributes.position.count * 2),
            2,
          ),
        )
      geom.applyMatrix4(
        new THREE.Matrix4().multiplyMatrices(inverse, n.matrixWorld),
      )
      // Reflections from imported GLBs need winding corrected after baking.
      const reflected = n.matrixWorld.determinant() * inverse.determinant() < 0
      if (reflected)
        for (const a of Object.values(geom.attributes)) {
          for (let i = 0; i < a.count; i += 3)
            for (let k = 0; k < a.itemSize; k++) {
              const j = (i + 1) * a.itemSize + k,
                l = (i + 2) * a.itemSize + k
              const tmp = a.array[j]
              a.array[j] = a.array[l]
              a.array[l] = tmp
            }
        }
      return geom
    })
    const geo = mergeGeometries(parts, false)
    parts.forEach((g) => g.dispose())
    if (!geo) continue
    const m = new THREE.Mesh(geo, nodes[0].material)
    m.castShadow = nodes[0].castShadow
    m.receiveShadow = nodes[0].receiveShadow
    nodes.forEach((n) => {
      for (const child of [...n.children]) group.attach(child)
      n.removeFromParent()
    })
    group.add(m)
  }
}
