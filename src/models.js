import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js'

// Replace a file or adjust its forward axis here. Every instance is grounded
// and centered before scaling, regardless of the source model's native units.
export const characters = [
  'male-a',
  'female-c',
  'male-d',
  'female-a',
  'male-c',
  'female-e',
  'male-e',
  'female-b',
  'male-f',
  'female-d',
  'male-b',
  'female-f',
].map((name) => 'character-' + name)
export const modelFiles = {
  desk: 'desk',
  chair: 'chair',
  monitor: 'monitor',
  keyboard: 'keyboard',
  plant: 'plant',
  evergreen: 'plant-small-1',
  succulent: 'plant-small-2',
  shelf: 'shelf',
  mug: 'mug',
  ...Object.fromEntries(characters.map((name) => [name, name])),
}
export async function loadModels() {
  const loader = new GLTFLoader()
  const entries = await Promise.all(
    Object.entries(modelFiles).map(async ([key, file]) => {
      const gltf = await loader.loadAsync(
        import.meta.env.BASE_URL + 'models/' + file + '.glb',
      )
      const bounds = new THREE.Box3().setFromObject(gltf.scene)
      return [
        key,
        {
          ...gltf,
          center: bounds.getCenter(new THREE.Vector3()),
          min: bounds.min,
          size: bounds.getSize(new THREE.Vector3()),
        },
      ]
    }),
  )
  return new ModelLibrary(new Map(entries))
}

const wood = new THREE.MeshStandardMaterial({
  color: 0xa06c42,
  roughness: 0.88,
})
const seat = new THREE.MeshStandardMaterial({ color: 0x395f51, roughness: 0.9 })
const leaf = new THREE.MeshStandardMaterial({
  color: 0x71944e,
  roughness: 0.88,
})
export class ModelLibrary {
  constructor(models) {
    this.models = models
  }
  place(
    key,
    parent,
    x,
    y,
    z,
    { height, width, depth, angle = 0, screen = null } = {},
  ) {
    const asset = this.models.get(key)
    const live = characters.includes(key)
    const object = live ? cloneSkeleton(asset.scene) : asset.scene.clone(true)
    const anchor = new THREE.Group()
    const scale = height
      ? height / asset.size.y
      : width
        ? width / asset.size.x
        : 1
    anchor.scale.set(
      width ? width / asset.size.x : scale,
      scale,
      depth ? depth / asset.size.z : scale,
    )
    object.position.set(-asset.center.x, -asset.min.y, -asset.center.z)
    object.traverse((node) => {
      if (!node.isMesh) return
      node.castShadow = node.receiveShadow = true
      if (key === 'desk' && node.material.name === 'wood') node.material = wood
      if (key === 'chair' && node.material.name === 'carpet')
        node.material = seat
      if (key === 'plant' && node.material.name === 'plant')
        node.material = leaf
      if (key === 'monitor' && node.material.name === 'metal' && screen) {
        node.material = screen
        // The source GLB's flat-color display has no useful image UVs.
        if (!node.geometry.userData.screenUV) {
          const g = node.geometry,
            p = g.attributes.position
          g.computeBoundingBox()
          const { min, max } = g.boundingBox,
            uv = []
          for (let i = 0; i < p.count; i++)
            uv.push(
              (p.getX(i) - min.x) / (max.x - min.x),
              (p.getY(i) - min.y) / (max.y - min.y),
            )
          g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
          g.userData.screenUV = true
        }
      }
    })
    anchor.add(object)
    anchor.rotation.y = angle
    anchor.position.set(x, y, z)
    parent.add(anchor)
    return { anchor, object, clips: asset.animations }
  }
}
