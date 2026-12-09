import * as THREE from 'three'

// The front promenade shows the mug clearly from the home camera. The return
// crosses the entire inner aisle and visits the executive steps beside Sales.
function buildRoute(runner) {
  const { origin } = runner
  const onBreak = runner.location.room === 'Break room'
  const door = [onBreak ? origin.x - 1.2 : origin.x + 0.82, origin.z]
  const points = [
    door,
    ...(onBreak
      ? [
          [11.55, 4.12],
          [9.58, 4.12],
        ]
      : []),
    [9.58, 4.94],
    [9.58, 6.2],
    [9.27, 7.24],
    [-9.27, 7.24],
    [-9.58, 6.2],
    [-9.58, 4.5],
    [-10.22, 4.12],
    [10.32, 4.12],
    [-4.32, 4.12],
    [-4.32, -1.98],
    [-7.12, -1.98],
    [-4.32, -1.98],
    [-4.32, 4.12],
    [door[0], 4.12],
    door,
  ]
  const segments = []
  let length = 0
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1]
    const dx = points[i][0] - x,
      dz = points[i][1] - z
    const distance = Math.hypot(dx, dz)
    if (distance === 0) continue
    segments.push({
      x,
      z,
      dx,
      dz,
      start: length,
      length: distance,
      heading: Math.atan2(dx, dz),
    })
    length += distance
  }
  return { segments, length }
}

export function createCoffeeRun(lib, runner, pose) {
  const route = buildRoute(runner)
  const hand = runner.arms[0] || runner.object
  const scale = runner.anchor.scale.x
  // Carry on the aisle-facing side of the westbound walk. Kenney's left hand
  // lies along the shoulder joint's local +X axis.
  const mug = lib.place('mug', hand, 0.3, -0.035, 0.1, {
    height: 0.52 / scale,
    angle: Math.PI,
  }).anchor
  mug.name = 'carried-mug'
  const ceramic = new THREE.MeshStandardMaterial({
    color: '#d85c35',
    roughness: 0.37,
  })
  mug.traverse((node) => {
    if (node.isMesh) node.material = ceramic
  })
  const coffee = new THREE.Mesh(
    new THREE.CylinderGeometry(0.096, 0.096, 0.008, 6),
    new THREE.MeshStandardMaterial({ color: '#422417', roughness: 0.26 }),
  )
  coffee.position.set(-0.048, 0.262, 0)
  mug.add(coffee)
  const steamCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.048, 0.28, 0),
    new THREE.Vector3(-0.065, 0.32, 0),
    new THREE.Vector3(-0.036, 0.36, 0),
    new THREE.Vector3(-0.055, 0.405, 0),
  ])
  mug.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(steamCurve, 10, 0.007, 5, false),
      new THREE.MeshBasicMaterial({
        color: '#fff6de',
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
      }),
    ),
  )
  mug.visible = false
  // Keep the carrying arm in the rig's authored holding pose while the legs walk.
  const hold = runner.clips.find((clip) => clip.name === 'holding-left')
  const rotation = hold?.tracks.find(
    (track) => track.name === 'arm-left.quaternion',
  )
  const grip = rotation
    ? new THREE.Quaternion().fromArray(rotation.values)
    : new THREE.Quaternion().setFromAxisAngle(
        new THREE.Vector3(0, 1, 0),
        -Math.PI / 3,
      )
  let active = false,
    traveled = 0
  function setActive(value) {
    active = value
    traveled = 0
    mug.visible = value
    pose(runner, value ? 'walk' : 'sit')
    runner.anchor.position.copy(runner.origin)
    runner.anchor.rotation.y = runner.direction
    runner.badge.position.y = value ? 2.31 / scale : runner.seatedBadgeY
    if (!value && runner.agent.status === 'idle' && runner.torso)
      runner.torso.rotation.x = -0.24
  }
  function advance(dt) {
    if (!active) return
    traveled = (traveled + dt * 2.9) % route.length
    const segment =
      route.segments.find((s) => traveled < s.start + s.length) ||
      route.segments.at(-1)
    const fraction = (traveled - segment.start) / segment.length
    runner.anchor.position.set(
      segment.x + segment.dx * fraction,
      0.04,
      segment.z + segment.dz * fraction,
    )
    runner.anchor.rotation.y = segment.heading
    runner.mixer.update(dt * 1.8)
    if (runner.arms[0]) runner.arms[0].quaternion.copy(grip)
  }
  return {
    setActive,
    advance,
    get active() {
      return active
    },
  }
}
