import { Sprite, SpriteMaterial } from 'three'
import { texture } from './geometry.js'

const styles = {
  working: ['Working', '#226446', '#9ef1b5'],
  paused: ['Paused', '#555c5d', '#d1d6d6'],
  idle: ['Idle', '#795516', '#ffda87'],
}
const materials = new Map()

// Sprites stay upright as the camera orbits. All agents in a state share one texture.
export function makeStatusBadge(status, actorScale) {
  if (!materials.has(status)) {
    const [label, background, accent] = styles[status]
    const map = texture(256, 80, (ctx) => {
      ctx.fillStyle = background
      ctx.beginPath()
      ctx.roundRect(3, 3, 250, 74, 37)
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = '#ffffffe0'
      ctx.stroke()
      ctx.fillStyle = accent
      ctx.beginPath()
      ctx.arc(33, 40, 8, 0, 2 * Math.PI)
      ctx.fill()
      ctx.fillStyle = 'white'
      ctx.font = '600 41px Arial'
      ctx.textBaseline = 'middle'
      ctx.fillText(label, 54, 42)
    })
    materials.set(
      status,
      new SpriteMaterial({
        map,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        toneMapped: false,
      }),
    )
  }
  const badge = new Sprite(materials.get(status))
  badge.name = 'status-' + status
  badge.scale.set(1.72 / actorScale, 0.54 / actorScale, 1)
  badge.renderOrder = 3
  return badge
}
