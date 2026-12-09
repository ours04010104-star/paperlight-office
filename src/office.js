import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { batchStatic, texture } from './geometry.js'
import { loadModels } from './models.js'
import { makeRoom } from './room.js'
import { installTeam } from './team.js'
import { wingWidth } from './locations.js'

const homeDirection = new THREE.Vector3(12, 16.6, 28).normalize()
const homeTarget = new THREE.Vector3(wingWidth / 2, 1.35, 0)
const followDirection = new THREE.Vector3(0.26, 0.88, 1).normalize()
const up = new THREE.Vector3(0, 1, 0)
export async function createOffice(
  agents,
  locations,
  onSelect,
  onFollowChange,
) {
  const canvas = document.querySelector('#scene'),
    viewport = canvas.parentElement
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.65))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.04
  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#dce4d4')
  scene.add(new THREE.HemisphereLight('#fff6e5', '#a8b0a3', 1.55))
  const sun = new THREE.DirectionalLight('#ffe0b6', 2.6)
  sun.position.set(-9 + wingWidth / 2, 20, 8)
  sun.target.position.x = wingWidth / 2
  scene.add(sun.target)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, {
    left: -22,
    right: 22,
    top: 22,
    bottom: -22,
    near: 0.5,
    far: 55,
  })
  sun.shadow.normalBias = 0.019
  sun.shadow.bias = -0.00025
  scene.add(sun)
  const fill = new THREE.DirectionalLight('#f6ead5', 0.61)
  fill.position.set(9, 6, -4)
  scene.add(fill)
  for (const x of [-9.9, -4.3, 5.5]) {
    const light = new THREE.PointLight('#ffbc71', 5.0, 4.2, 2)
    light.position.set(x, 2.6, -6.87)
    scene.add(light)
  }
  const pattern = texture(64, 64, (c) => {
    c.fillStyle = '#dce4d6'
    c.fillRect(0, 0, 64, 64)
    c.fillStyle = '#abbaa6'
    c.beginPath()
    c.arc(32, 32, 1.7, 0, Math.PI * 2)
    c.fill()
  })
  pattern.wrapS = pattern.wrapT = THREE.RepeatWrapping
  pattern.repeat.set(180, 180)
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(160, 160),
    new THREE.MeshBasicMaterial({ map: pattern, toneMapped: false }),
  )
  ground.rotation.x = -Math.PI / 2
  ground.position.y = -0.608
  scene.add(ground)
  const shadowFloor = new THREE.Mesh(
    ground.geometry,
    new THREE.ShadowMaterial({
      color: '#53634e',
      opacity: 0.25,
      depthWrite: false,
    }),
  )
  shadowFloor.rotation.x = -Math.PI / 2
  shadowFloor.position.y = -0.604
  shadowFloor.receiveShadow = true
  scene.add(shadowFloor)
  const contact = texture(256, 256, (c) => {
    const g = c.createRadialGradient(128, 128, 40, 128, 128, 128)
    g.addColorStop(0, 'rgba(45,52,31,.75)')
    g.addColorStop(0.72, 'rgba(52,56,37,.32)')
    g.addColorStop(1, 'rgba(52,56,37,0)')
    c.fillStyle = g
    c.fillRect(0, 0, 256, 256)
  })
  const shade = new THREE.Mesh(
    new THREE.PlaneGeometry(32, 24),
    new THREE.MeshBasicMaterial({
      map: contact,
      transparent: true,
      depthWrite: false,
    }),
  )
  shade.rotation.x = -Math.PI / 2
  shade.scale.x = 1 + wingWidth / 22.8
  shade.position.set(0.35 + wingWidth / 2, -0.597, 0.3)
  scene.add(shade)
  const staticRoom = new THREE.Group(),
    movers = new THREE.Group()
  scene.add(staticRoom, movers)
  const library = await loadModels()
  makeRoom(staticRoom, library, agents)
  const team = installTeam(library, staticRoom, movers, agents, locations)
  // Local contact shadows under furniture soften the small diorama-scale details.
  for (const p of team.people) {
    const blob = new THREE.Mesh(
      new THREE.PlaneGeometry(3.0, 2.65),
      shade.material,
    )
    blob.rotation.x = -Math.PI / 2
    blob.position.set(p.deskSeat.x, p.deskSeat.y - 0.702, p.deskSeat.z + 0.45)
    blob.position.y += 0.035
    staticRoom.add(blob)
  }
  batchStatic(staticRoom)
  const camera = new THREE.OrthographicCamera(-15, 15, 10, -10, 0.1, 160)
  const controls = new OrbitControls(camera, canvas)
  controls.enableDamping = true
  controls.dampingFactor = 0.095
  controls.enablePan = false
  controls.minPolarAngle = 0.33
  controls.maxPolarAngle = Math.PI * 0.435
  controls.minAzimuthAngle = -Math.PI * 0.43
  controls.maxAzimuthAngle = Math.PI * 0.43
  controls.minZoom = 0.76
  controls.maxZoom = 4.5
  controls.rotateSpeed = 0.75
  controls.zoomSpeed = 0.85
  controls.target.copy(homeTarget)
  camera.position.copy(homeTarget).addScaledVector(homeDirection, 46)
  let introStart = performance.now(),
    intro = true,
    focus = null,
    isCoffee = false,
    following = false,
    hoverId = null
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  if (motion.matches) intro = false
  const diagonal = new THREE.Vector3(1, 0, 0)
    .crossVectors(up, homeDirection)
    .normalize()
  const vertical = new THREE.Vector3().crossVectors(homeDirection, diagonal)
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    const aspect = w / h
    // Fit the whole cutaway at any viewport shape. Docked controls occupy the corners.
    let xa = 0,
      ya = 0
    for (const x of [-11.5, 11.5 + wingWidth])
      for (const z of [-8, 8])
        for (const y of [-0.6, z < 0 || x < 0 ? 4.2 : 0.7]) {
          const pt = new THREE.Vector3(x, y, z).sub(homeTarget)
          xa = Math.max(xa, Math.abs(pt.dot(diagonal)))
          ya = Math.max(ya, Math.abs(pt.dot(vertical)))
        }
    const half = Math.max(ya * 1.045, (xa / aspect) * 1.075)
    camera.left = -half * aspect
    camera.right = half * aspect
    camera.top = half
    camera.bottom = -half
    camera.updateProjectionMatrix()
  }
  new ResizeObserver(resize).observe(viewport)
  resize()
  controls.update()
  const picker = new THREE.Raycaster(),
    pointer = new THREE.Vector2(),
    tag = document.querySelector('#hover-tag')
  let down = null
  function hit(e) {
    const rect = canvas.getBoundingClientRect()
    pointer.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      1 - ((e.clientY - rect.top) / rect.height) * 2,
    )
    picker.setFromCamera(pointer, camera)
    return picker.intersectObjects(team.proxies, false)[0]?.object.userData.id
  }
  function clearHover() {
    hoverId = null
    tag.hidden = true
    canvas.style.cursor = 'grab'
  }
  canvas.addEventListener('pointermove', (e) => {
    if (down || e.pointerType === 'touch') {
      clearHover()
      return
    }
    hoverId = hit(e)
    if (!hoverId) {
      clearHover()
      return
    }
    const agent = agents.find((a) => a.id === hoverId),
      rect = canvas.getBoundingClientRect()
    tag.textContent = agent.name + ' · ' + agent.status
    tag.hidden = false
    const x = THREE.MathUtils.clamp(
      e.clientX - rect.left,
      tag.offsetWidth / 2 + 4,
      rect.width - tag.offsetWidth / 2 - 4,
    )
    tag.style.left = x + 'px'
    tag.style.top = Math.max(50, e.clientY - rect.top) + 'px'
    canvas.style.cursor = 'pointer'
  })
  canvas.addEventListener('pointerleave', clearHover)
  canvas.addEventListener('pointerdown', (e) => {
    down = [e.clientX, e.clientY]
    clearHover()
  })
  canvas.addEventListener('pointercancel', () => {
    down = null
    clearHover()
  })
  canvas.addEventListener('pointerup', (e) => {
    if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 5) {
      const id = hit(e)
      if (id) onSelect(id)
    }
    down = null
  })
  function cancelFlight() {
    intro = false
    focus = null
  }
  controls.addEventListener('start', cancelFlight)
  function fly(target, zoom, direction = homeDirection) {
    cancelFlight()
    clearHover()
    focus = {
      start: performance.now(),
      from: controls.target.clone(),
      to: target.clone(),
      pos: camera.position.clone(),
      end: target.clone().addScaledVector(direction, 46),
      zoom: camera.zoom,
      endZoom: zoom,
    }
  }
  let last = performance.now(),
    lastShadow = 0,
    time = 0
  const trackingTarget = new THREE.Vector3()
  const trackingStep = new THREE.Vector3()
  function setFollow(value) {
    following = Boolean(value && isCoffee)
    onFollowChange(following)
    if (following) {
      trackingTarget.copy(team.runner.anchor.position)
      trackingTarget.y = 1.12
      fly(trackingTarget, 2.5, followDirection)
    } else {
      cancelFlight()
    }
  }
  function frame(now) {
    requestAnimationFrame(frame)
    if (document.hidden || !viewport.offsetWidth) {
      last = now
      return
    }
    const dt = Math.min((now - last) / 1000, 0.07)
    last = now
    time += dt
    if (intro) {
      const t = Math.min((now - introStart) / 2300, 1),
        s = 1 - (1 - t) ** 3
      const direction = homeDirection.clone().applyAxisAngle(up, (1 - s) * 0.17)
      camera.position.copy(homeTarget).addScaledVector(direction, 46)
      camera.zoom = 0.81 + s * 0.19
      camera.updateProjectionMatrix()
      if (t === 1) intro = false
    }
    team.update(dt, time, motion.matches)
    if (following) {
      trackingTarget.copy(team.runner.anchor.position)
      trackingTarget.y = 1.12
      if (focus) {
        focus.to.copy(trackingTarget)
        focus.end.copy(trackingTarget).addScaledVector(followDirection, 46)
      } else {
        trackingStep.subVectors(trackingTarget, controls.target)
        controls.target.add(trackingStep)
        camera.position.add(trackingStep)
      }
    }
    if (focus) {
      const t = motion.matches ? 1 : Math.min((now - focus.start) / 680, 1),
        s = t * t * (3 - 2 * t)
      controls.target.lerpVectors(focus.from, focus.to, s)
      camera.position.lerpVectors(focus.pos, focus.end, s)
      camera.zoom = THREE.MathUtils.lerp(focus.zoom, focus.endZoom, s)
      camera.updateProjectionMatrix()
      if (t === 1) focus = null
    }
    if (isCoffee && now - lastShadow > 150) {
      renderer.shadowMap.needsUpdate = true
      lastShadow = now
    }
    controls.update()
    const heading = controls.getAzimuthalAngle()
    for (const display of team.displays) display.rotation.y = heading
    renderer.render(scene, camera)
  }
  requestAnimationFrame(frame)
  return {
    canRunCoffee: Boolean(team.runner),
    runnerId: team.runner?.agent.id,
    viewRoom(room) {
      setFollow(false)
      if (room === 'Break room') fly(new THREE.Vector3(18.0, 1.1, 2.4), 1.94)
      else if (room === 'Conference room')
        fly(new THREE.Vector3(11.6, 1.2, -5.12), 2.25)
      else fly(homeTarget, 1)
    },
    reset() {
      setFollow(false)
      fly(homeTarget, 1)
    },
    zoom(factor) {
      cancelFlight()
      camera.zoom = THREE.MathUtils.clamp(
        camera.zoom * factor,
        controls.minZoom,
        controls.maxZoom,
      )
      camera.updateProjectionMatrix()
    },
    focus(id) {
      setFollow(false)
      const p = team.people.find((p) => p.agent.id === id)
      if (p)
        fly(
          new THREE.Vector3(
            p.anchor.position.x,
            1.2,
            p.anchor.position.z + 0.15,
          ),
          2.65,
        )
    },
    coffee(value) {
      isCoffee = value
      team.setCoffee(value)
      if (!value && following) {
        setFollow(false)
        fly(homeTarget, 1)
      }
      renderer.shadowMap.needsUpdate = true
    },
    follow: setFollow,
  }
}
