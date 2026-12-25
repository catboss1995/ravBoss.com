// 首頁「鍛造一把劍」捲動 3D 動畫（three.js，模型全部由程式產生）。
// 改自零件開發鋪沒採用的兩段動態：首屏的咬合齒輪組，以及「機械貓頭→齒輪隧道」的捲動運鏡。
// 區塊釘住畫面，捲動進度 p（0→1）控制：鐵砧上打鐵 → 穿過齒輪隧道、劍身冷卻 → 魔法陣中附魔。
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const lerp = (a, b, t) => a + (b - a) * t
const smooth = (t) => t * t * (3 - 2 * t)

// 關鍵影格：[[進度, 值], ...]，中間平滑補間
function track(p, keys) {
  if (p <= keys[0][0]) return keys[0][1]
  for (let i = 1; i < keys.length; i++) {
    if (p <= keys[i][0]) {
      const [p0, v0] = keys[i - 1]
      const [p1, v1] = keys[i]
      return lerp(v0, v1, smooth((p - p0) / (p1 - p0)))
    }
  }
  return keys[keys.length - 1][1]
}

// 盧恩符文的筆畫（單位方格內的線段），自己畫就不必依賴裝置有沒有符文字型
const RUNES = [
  [[0.3, 0, 0.3, 1], [0.3, 0.1, 0.8, 0.3], [0.3, 0.4, 0.8, 0.6]],
  [[0.5, 0, 0.5, 1], [0.5, 0, 0.15, 0.35], [0.5, 0, 0.85, 0.35]],
  [[0.3, 0, 0.3, 1], [0.3, 0, 0.75, 0.25], [0.75, 0.25, 0.3, 0.5], [0.3, 0.5, 0.8, 1]],
  [[0.2, 0, 0.2, 1], [0.8, 0, 0.8, 1], [0.2, 0.35, 0.8, 0.65]],
  [[0.75, 0, 0.3, 0.35], [0.3, 0.35, 0.7, 0.65], [0.7, 0.65, 0.25, 1]],
  [[0.5, 0, 0.15, 0.4], [0.15, 0.4, 0.5, 0.75], [0.5, 0.75, 0.85, 0.4], [0.85, 0.4, 0.5, 0], [0.5, 0.75, 0.2, 1], [0.5, 0.75, 0.8, 1]],
  [[0.2, 0, 0.8, 1], [0.8, 0, 0.2, 1]],
  [[0.2, 0, 0.2, 1], [0.8, 0, 0.8, 1], [0.2, 0, 0.8, 0.45], [0.8, 0, 0.2, 0.45]]
]
function strokeRune(ctx, i, x, y, w, h) {
  ctx.beginPath()
  for (const [x1, y1, x2, y2] of RUNES[i % RUNES.length]) {
    ctx.moveTo(x + (x1 - 0.5) * w, y + (y1 - 0.5) * h)
    ctx.lineTo(x + (x2 - 0.5) * w, y + (y2 - 0.5) * h)
  }
  ctx.stroke()
}

function canvasTexture(w, h, paint) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  paint(c.getContext('2d'), w, h)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function magicCircleTexture() {
  return canvasTexture(1024, 1024, (ctx, w) => {
    ctx.translate(w / 2, w / 2)
    ctx.strokeStyle = '#fff'
    ctx.lineCap = 'round'
    ctx.shadowColor = '#fff'
    ctx.shadowBlur = 12
    const ring = (r, lw) => {
      ctx.lineWidth = lw
      ctx.beginPath()
      ctx.arc(0, 0, r, 0, Math.PI * 2)
      ctx.stroke()
    }
    ring(490, 5); ring(470, 2); ring(385, 4); ring(210, 3); ring(120, 2)
    const poly = (n, skip, r, off) => {
      ctx.beginPath()
      for (let i = 0; i <= n; i++) {
        const a = off + ((i * skip) / n) * Math.PI * 2
        ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r)
      }
      ctx.stroke()
    }
    ctx.lineWidth = 3
    poly(8, 3, 385, 0)
    poly(4, 1, 210, Math.PI / 4)
    poly(4, 1, 210, 0)
    ctx.lineWidth = 5
    for (let i = 0; i < 24; i++) {
      ctx.save()
      ctx.rotate((i / 24) * Math.PI * 2)
      strokeRune(ctx, i * 3 + (i >> 3), 0, -428, 32, 50)
      ctx.restore()
    }
  })
}

export async function createForgeScene({ section, stage, canvas }) {
  const small = window.matchMedia('(max-width: 768px)').matches
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  let dpr = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75)
  renderer.setPixelRatio(dpr)
  renderer.toneMapping = THREE.ACESFilmicToneMapping

  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environmentIntensity = 0.32
  scene.background = new THREE.Color()
  scene.fog = new THREE.Fog(0x000000, 10, 30)
  const camera = new THREE.PerspectiveCamera(35, 2, 0.1, 90)

  const key = new THREE.DirectionalLight(0xffe2c4, 1.3)
  key.position.set(4, 8, 7)
  const rim = new THREE.DirectionalLight(0xff6a2a, 2.2)
  rim.position.set(-6, 2, -5)
  const fire = new THREE.PointLight(0xff7a2a, 30, 14)
  fire.position.set(0, 1.3, 1.2)
  const arcane = new THREE.PointLight(0x5ab4ff, 0, 16)
  scene.add(key, rim, fire, arcane)

  const metal = (color, metalness, roughness, extra) => new THREE.MeshStandardMaterial({ color, metalness, roughness, ...extra })
  const mat = {
    iron: metal(0x4a4541, 0.85, 0.5),
    dark: metal(0x2e2824, 0.7, 0.55),
    brass: metal(0xc99b52, 0.9, 0.3),
    steel: metal(0xb9b2aa, 0.92, 0.3),
    copper: metal(0xa8552a, 0.8, 0.38),
    wood: metal(0x4b2e1a, 0, 0.85),
    leather: metal(0x3a1d12, 0, 0.75),
    gem: metal(0x1b3a66, 0.2, 0.12, { emissive: 0x4aa8ff, emissiveIntensity: 0 })
  }

  /* ---------- 齒輪（零件鋪的咬合齒輪） ---------- */
  const MOD = 0.2
  function gear(teeth, hole, material, { depth = 0.42, spokes = teeth >= 16 } = {}) {
    const pitch = (MOD * teeth) / 2
    const rOut = pitch + MOD
    const rRoot = pitch - 1.25 * MOD
    const step = (Math.PI * 2) / teeth
    const s = new THREE.Shape()
    for (let i = 0; i < teeth; i++) {
      const a = i * step
      const pts = [[rRoot, a - step * 0.5], [rRoot, a - step * 0.28], [rOut, a - step * 0.16], [rOut, a + step * 0.16], [rRoot, a + step * 0.28]]
      pts.forEach(([r, t], j) => s[i || j ? 'lineTo' : 'moveTo'](Math.cos(t) * r, Math.sin(t) * r))
    }
    s.closePath()
    const hp = new THREE.Path()
    hp.absarc(0, 0, hole, 0, Math.PI * 2, true)
    s.holes.push(hp)
    if (spokes) {
      for (let k = 0; k < 5; k++) {
        const t = (k / 5) * Math.PI * 2
        const r = (hole + rRoot) / 2
        const q = new THREE.Path()
        q.absarc(Math.cos(t) * r, Math.sin(t) * r, (rRoot - hole) * 0.28, 0, Math.PI * 2, true)
        s.holes.push(q)
      }
    }
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 2, curveSegments: small ? 14 : 22 })
    g.center()
    const m = new THREE.Mesh(g, material)
    m.userData = { teeth, pitch }
    return m
  }

  // 工坊後方帶動風箱的齒輪組
  const works = new THREE.Group()
  const main = gear(20, 0.45, mat.copper)
  works.add(main)
  const meshed = [
    { g: gear(11, 0.3, mat.brass), phi: -0.45 },
    { g: gear(14, 0.35, mat.dark), phi: 2.25 },
    { g: gear(8, 0.22, mat.steel), phi: 1.05 }
  ]
  for (const m of meshed) {
    const d = main.userData.pitch + m.g.userData.pitch
    m.g.position.set(Math.cos(m.phi) * d, Math.sin(m.phi) * d, 0)
    works.add(m.g)
  }
  works.position.set(3.2, 2.1, -5)
  works.rotation.set(0, -0.35, 0)
  scene.add(works)
  function turnGears(theta) {
    main.rotation.z = theta
    for (const m of meshed) {
      const ratio = main.userData.teeth / m.g.userData.teeth
      m.g.rotation.z = -ratio * (theta - m.phi) + m.phi + Math.PI - Math.PI / m.g.userData.teeth
    }
  }

  // 隧道：一圈圈中空大齒輪
  const TUNNEL_Y = 1
  const tunnel = [0, 1, 2, 3, 4, 5, 6].map((i) => {
    const g = gear(26, 1.95, [mat.brass, mat.dark, mat.copper, mat.iron][i % 4], { spokes: false })
    g.position.set(0, TUNNEL_Y, -8 - i * 2.5)
    g.userData.dir = i % 2 ? -1 : 1
    scene.add(g)
    return g
  })

  /* ---------- 鐵砧 ---------- */
  const workshop = new THREE.Group()
  const prof = new THREE.Shape()
  ;[[-1.5, 0], [1.35, 0], [1.35, -0.42], [0.62, -0.62], [0.5, -1.05], [0.95, -1.4], [0.95, -1.62], [-0.95, -1.62], [-0.95, -1.4], [-0.5, -1.05], [-0.62, -0.62], [-1.5, -0.42]]
    .forEach(([x, y], i) => prof[i ? 'lineTo' : 'moveTo'](x, y))
  prof.closePath()
  const body = new THREE.Mesh(new THREE.ExtrudeGeometry(prof, { depth: 0.95, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 2 }), mat.iron)
  body.position.set(0, -0.05, -0.475)
  const horn = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.5, 28), mat.iron)
  horn.rotation.z = Math.PI / 2
  horn.scale.z = 1.25
  horn.position.set(-2.2, -0.24, 0)
  const stump = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.4, 1.7, 24), mat.wood)
  stump.position.y = -2.55
  workshop.add(body, horn, stump)
  for (const y of [-2, -3.05]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(1.31 - (y + 2) * 0.09, 0.055, 8, 48), mat.dark)
    band.rotation.x = Math.PI / 2
    band.position.y = y
    workshop.add(band)
  }
  scene.add(workshop)

  /* ---------- 鐵鎚：以握柄末端為支點 ---------- */
  const HIT_X = 0.35
  const hammer = new THREE.Group()
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.1, 2.7, 14), mat.wood)
  handle.rotation.x = Math.PI / 2
  handle.position.z = -1.35
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.8, 8), mat.steel)
  head.position.z = -2.6
  const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.36, 0.5), mat.dark)
  cheek.position.z = -2.6
  hammer.add(handle, head, cheek)
  scene.add(hammer)

  /* ---------- 劍：劍身沿 +Y，護手在原點 ---------- */
  const LEN = 3.6
  function bladeGeometry() {
    const rows = [[0, 0.25, 0.075], [LEN * 0.55, 0.215, 0.062], [LEN * 0.86, 0.17, 0.048], [LEN, 0.002, 0.002]]
    const pos = []
    const uv = []
    const pt = (r, k) => {
      const [y, w, t] = rows[r]
      return [[-w, y, 0], [0, y, t], [w, y, 0], [0, y, -t]][k % 4]
    }
    for (let r = 0; r < rows.length - 1; r++) {
      for (let k = 0; k < 4; k++) {
        const q = [pt(r, k), pt(r, k + 1), pt(r + 1, k + 1), pt(r + 1, k)]
        for (const i of [0, 1, 2, 0, 2, 3]) {
          pos.push(...q[i])
          uv.push(q[i][0] + 0.5, q[i][1] / LEN)
        }
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    g.computeVertexNormals()
    return g
  }
  // 紅熱分佈：靠護手較暗，敲打處最亮
  const heatMap = canvasTexture(4, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, h, 0, 0)
    g.addColorStop(0, '#1a0400')
    g.addColorStop(0.22, '#8a1a00')
    g.addColorStop(0.55, '#ff8a1c')
    g.addColorStop(0.8, '#ff5206')
    g.addColorStop(1, '#b82600')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
  })
  const bladeMat = metal(0xc9ced6, 0.95, 0.22, { emissive: 0xffffff, emissiveMap: heatMap, emissiveIntensity: 0, side: THREE.DoubleSide, flatShading: true })
  const sword = new THREE.Group()
  sword.add(new THREE.Mesh(bladeGeometry(), bladeMat))
  const guard = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.15, 0.24), mat.brass)
  sword.add(guard)
  for (const s of [-1, 1]) {
    const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.17), mat.brass)
    tip.position.set(s * 0.68, 0.02, 0)
    sword.add(tip)
  }
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.95, 14), mat.leather)
  grip.position.y = -0.54
  sword.add(grip)
  for (let i = 0; i < 6; i++) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.018, 6, 20), mat.brass)
    r.rotation.x = Math.PI / 2 + 0.25
    r.position.y = -0.2 - i * 0.135
    sword.add(r)
  }
  const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 14), mat.brass)
  pommel.position.y = -1.1
  sword.add(pommel)
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.13), mat.gem)
  gem.scale.z = 1.7
  sword.add(gem)

  const glowMat = (map) => new THREE.MeshBasicMaterial({ map, color: 0x9adcff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false })
  const runeMat = glowMat(canvasTexture(64, 640, (ctx, w, h) => {
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 5
    ctx.lineCap = 'round'
    ctx.shadowColor = '#fff'
    ctx.shadowBlur = 10
    for (let i = 0; i < 8; i++) strokeRune(ctx, i, w / 2, 44 + i * ((h - 88) / 7), 30, 50)
  }))
  for (const s of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 2.3), runeMat)
    m.position.set(0, 1.5, s * 0.082)
    if (s < 0) m.rotation.y = Math.PI
    m.rotation.z = Math.PI // 劍尖朝下時符文是正的
    sword.add(m)
  }
  scene.add(sword)

  /* ---------- 附魔：魔法陣、浮空碎晶 ---------- */
  const END_Z = -36
  const circleTex = magicCircleTexture()
  const floorMat = glowMat(circleTex)
  const backMat = glowMat(circleTex)
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 8.5), floorMat)
  floor.rotation.x = -Math.PI / 2
  floor.position.set(0, -2, END_Z)
  const back = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), backMat)
  back.position.set(0, 0.5, END_Z - 3)
  scene.add(floor, back)
  const crystalMat = metal(0x2a4a7a, 0.3, 0.15, { emissive: 0x2f7fd6, emissiveIntensity: 0.7, flatShading: true })
  const crystals = Array.from({ length: 12 }, (_, i) => {
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.08 + (i % 4) * 0.035), crystalMat)
    m.scale.y = 1.9
    m.userData = { a: (i / 12) * Math.PI * 2, r: 2.8 + (i % 3) * 0.6, y: -1.2 + ((i * 5) % 12) * 0.32, s: 0.5 + (i % 5) * 0.14 }
    scene.add(m)
    return m
  })

  /* ---------- 粒子：敲擊火花、餘燼 ---------- */
  const dot = canvasTexture(64, 64, (ctx, w) => {
    const g = ctx.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2)
    g.addColorStop(0, '#fff')
    g.addColorStop(0.35, 'rgba(255,255,255,.55)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, w)
  })
  function points(n, size) {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3).fill(-999), 3))
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
    const o = new THREE.Points(g, new THREE.PointsMaterial({ map: dot, size, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }))
    o.frustumCulled = false
    scene.add(o)
    return o
  }
  const NS = small ? 180 : 360
  const sparks = points(NS, 0.13)
  const sp = Array.from({ length: NS }, () => ({ life: 0, max: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }))
  let next = 0
  function strike() {
    for (let i = 0; i < (small ? 45 : 90); i++) {
      const s = sp[next++ % NS]
      const a = Math.random() * Math.PI * 2
      const v = 1.5 + Math.random() * 4.5
      s.x = HIT_X; s.y = 0.2; s.z = 0
      s.vx = Math.cos(a) * v; s.vz = Math.sin(a) * v; s.vy = 1 + Math.random() * 4.2
      s.life = s.max = 0.45 + Math.random() * 0.75
    }
    flash = 1
  }
  const NE = small ? 110 : 240
  const embers = points(NE, 0.09)
  const em = Array.from({ length: NE }, (_, i) => ({ x: (Math.random() - 0.5) * 13, y: Math.random() * 9, z: i % 3 ? 3 - Math.random() * 9 : END_Z + 5 - Math.random() * 9, s: 0.25 + Math.random() * 0.7, p: Math.random() * 6 }))
  const flare = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: 0xffb050, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }))
  flare.position.set(HIT_X, 0.25, 0.2)
  scene.add(flare)

  /* ---------- 版面、捲動、滑鼠 ---------- */
  let W = 1, H = 1, portrait = false
  function layout() {
    W = stage.clientWidth
    H = stage.clientHeight
    renderer.setSize(W, H, false)
    camera.aspect = W / H
    portrait = camera.aspect < 0.9
    camera.fov = portrait ? 48 : 35
    // 導覽列蓋住上緣，畫面中心往下移半個導覽列的高度
    const nav = document.querySelector('.navbar')
    camera.setViewOffset(W, H, 0, -(nav ? nav.offsetHeight : 0) / 2, W, H)
    camera.updateProjectionMatrix()
  }
  const beats = [...stage.querySelectorAll('.forge-beat')].map((el) => ({ el, on: el.dataset.on.split(',').map(Number) }))
  const bar = stage.querySelector('.forge-bar i')
  let goal = 0, p = 0
  function readScroll() {
    goal = clamp(-section.getBoundingClientRect().top / Math.max(1, section.offsetHeight - H))
  }
  const mouse = { x: 0, y: 0, cx: 0, cy: 0 }
  const onMove = (e) => {
    if (e.pointerType !== 'mouse') return
    mouse.x = (e.clientX / W - 0.5) * 2
    mouse.y = (e.clientY / H - 0.5) * 2
  }
  const onLeave = () => { mouse.x = mouse.y = 0 }

  const cSteel = new THREE.Color(0xc9ced6), cHot = new THREE.Color(0x1c0d08)
  const colFire = new THREE.Color(0x140d08), colArc = new THREE.Color(0x090d1f)
  const cFire = new THREE.Color(0xff8a30), cArc = new THREE.Color(0x6cc0ff), cTmp = new THREE.Color()
  const Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1)
  const q = () => new THREE.Quaternion()
  const qLie = q().setFromAxisAngle(Z, -Math.PI / 2).multiply(q().setFromAxisAngle(Y, Math.PI / 2))
  const qDown = q(), qSpin = q()
  const look = new THREE.Vector3()
  let t = 0, flash = 0, cycle = 0
  const PERIOD = 1.7

  function draw(dt) {
    t += dt
    p += (goal - p) * (1 - Math.exp(-dt * 6))
    if (Math.abs(goal - p) < 0.0002) p = goal
    mouse.cx += (mouse.x - mouse.cx) * 0.06
    mouse.cy += (mouse.y - mouse.cy) * 0.06

    const mix = track(p, [[0.5, 0], [0.74, 1]])
    const arc = track(p, [[0.55, 0], [0.84, 1]])
    const lift = track(p, [[0.2, 0], [0.4, 1]])
    const flip = track(p, [[0.52, 0], [0.76, 1]])

    // 鏡頭：文字在左時把主體推到右邊；手機則把主體往上推
    const side = portrait ? 0 : track(p, [[0, -2.3], [0.32, 0], [0.7, 0], [0.88, -2.3]])
    const drop = portrait ? track(p, [[0, -1.7], [0.32, 0], [0.7, 0], [0.88, -1.6]]) : 0
    const z = track(p, [[0, portrait ? 14.5 : 9.8], [0.26, portrait ? 11 : 7.2], [0.68, -20], [0.88, portrait ? END_Z + 13 : END_Z + 9.4], [1, portrait ? END_Z + 12.6 : END_Z + 9]])
    const y = track(p, [[0, 1.7], [0.3, 1.9], [0.45, TUNNEL_Y], [0.68, TUNNEL_Y], [0.88, 0.7]])
    camera.position.set(side + mouse.cx * 0.45, y + drop - mouse.cy * 0.3, z)
    look.set(side, track(p, [[0, 0.15], [0.3, 0.6], [0.45, TUNNEL_Y], [0.68, TUNNEL_Y], [0.88, 0.15]]) + drop, z - 9)
    camera.lookAt(look)

    scene.background.lerpColors(colFire, colArc, mix)
    scene.fog.color.copy(scene.background)
    scene.fog.near = 11
    scene.fog.far = 27
    rim.color.lerpColors(cFire, cArc, mix)

    // 打鐵
    const workOn = p < 0.45
    workshop.visible = hammer.visible = works.visible = workOn
    const away = track(p, [[0.17, 0], [0.28, 1]])
    const before = cycle
    cycle = (t % PERIOD) / PERIOD
    let swing
    if (cycle < 0.55) swing = smooth(cycle / 0.55)
    else if (cycle < 0.7) swing = 1
    else if (cycle < 0.8) swing = 1 - Math.pow((cycle - 0.7) / 0.1, 2)
    else swing = Math.sin(((cycle - 0.8) / 0.2) * Math.PI) * 0.1
    if (before < 0.8 && before >= 0.5 && cycle >= 0.8 && away < 0.05) strike()
    hammer.position.set(HIT_X + away * 2.5, 0.62 + away * 3.5, 2.6)
    hammer.rotation.set(swing * 0.95, 0, 0)
    flash *= Math.exp(-dt * 7)
    flare.material.opacity = flash * 0.9
    flare.scale.setScalar(1.2 + flash * 2.6)
    turnGears(t * 0.35 + p * 3)

    // 劍：躺在鐵砧 → 浮起、飛過隧道 → 劍尖朝下懸在魔法陣上
    const heat = track(p, [[0.24, 1], [0.6, 0]])
    bladeMat.color.lerpColors(cSteel, cHot, heat)
    bladeMat.emissiveIntensity = heat * (1.05 + Math.sin(t * 5) * 0.07 + flash * 0.7)
    const sz = track(p, [[0.24, 0], [0.7, END_Z]])
    const bob = Math.sin(t * 1.1) * 0.08
    sword.position.set(lerp(-1.8, lerp(-1.8, 0, flip), lift), lerp(0.1, lerp(TUNNEL_Y, 2, flip) + bob, lift), sz)
    qSpin.setFromAxisAngle(Y, t * 0.35 * arc + p * 9 * lift)
    qDown.setFromAxisAngle(Z, -Math.PI)
    sword.quaternion.copy(qLie)
    if (lift > 0) {
      const qFly = q().setFromAxisAngle(Z, -Math.PI / 2).multiply(q().setFromAxisAngle(Y, Math.PI / 2 + p * 9 * lift))
      sword.quaternion.copy(qFly.slerp(qDown.multiply(qSpin), flip))
    }
    fire.position.z = sz + 1.2
    fire.intensity = heat * (13 + Math.sin(t * 9) * 2 + flash * 45)
    arcane.position.set(0, 0.5, END_Z + 2)
    arcane.intensity = arc * (42 + Math.sin(t * 2) * 8)
    runeMat.opacity = arc * (0.75 + Math.sin(t * 2.4) * 0.25)
    mat.gem.emissiveIntensity = arc * 2.4

    tunnel.forEach((g, i) => {
      const s = track(p, [[0.2 + i * 0.012, 0], [0.36 + i * 0.012, 1.45]])
      g.visible = s > 0.001 && p < 0.86
      g.scale.setScalar(Math.max(0.001, s))
      g.rotation.z = g.userData.dir * (t * 0.25 + p * 7) + i * 0.3
    })

    floor.visible = back.visible = p > 0.55
    floorMat.opacity = arc * 0.85
    backMat.opacity = arc * 0.4
    floor.rotation.z = t * 0.18
    back.rotation.z = -t * 0.1
    floor.scale.setScalar(lerp(0.3, 1, arc))
    back.scale.setScalar(lerp(0.5, 1, arc))
    crystals.forEach((c) => {
      const u = c.userData
      const a = u.a + t * 0.16
      c.visible = arc > 0.01
      c.position.set(Math.cos(a) * u.r, u.y + Math.sin(t * u.s + u.a) * 0.25, END_Z + Math.sin(a) * u.r)
      c.rotation.y = t * u.s
      c.scale.set(arc, arc * 1.9, arc)
    })

    // 粒子
    const sPos = sparks.geometry.attributes.position, sCol = sparks.geometry.attributes.color
    sp.forEach((s, i) => {
      if (s.life <= 0) return
      s.life -= dt
      s.vy -= 9.8 * dt
      s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt
      const k = clamp(s.life / s.max)
      sPos.setXYZ(i, s.x, s.life > 0 ? s.y : -999, s.z)
      sCol.setXYZ(i, k * 1.6, k * k * 1.1, k * k * k * 0.7)
    })
    sPos.needsUpdate = sCol.needsUpdate = true
    const ePos = embers.geometry.attributes.position, eCol = embers.geometry.attributes.color
    em.forEach((e, i) => {
      const yy = (e.y + t * e.s) % 9
      const k = Math.sin((yy / 9) * Math.PI) * (0.6 + 0.4 * Math.sin(t * 3 + e.p))
      ePos.setXYZ(i, e.x + Math.sin(t * 0.6 + e.p) * 0.4, yy - 3, e.z)
      cTmp.copy(e.z < END_Z + 8 ? cArc : cFire)
      eCol.setXYZ(i, cTmp.r * k, cTmp.g * k, cTmp.b * k)
    })
    ePos.needsUpdate = eCol.needsUpdate = true

    // 文字
    stage.classList.toggle('is-arcane', mix > 0.5)
    for (const { el, on: [a, b, c, d] } of beats) {
      const o = Math.min(a === b ? 1 : clamp((p - a) / (b - a)), c === d ? 1 : 1 - clamp((p - c) / (d - c)))
      el.style.opacity = o.toFixed(3)
      el.style.visibility = o > 0.01 ? 'visible' : 'hidden'
      el.style.setProperty('--y', `${((p < b ? 1 - o : o - 1) * 46).toFixed(1)}px`)
      el.classList.toggle('is-on', o > 0.5)
    }
    bar.style.transform = `scaleX(${p.toFixed(4)})`
    renderer.render(scene, camera)
  }

  /* ---------- 迴圈：離開畫面或分頁隱藏時暫停；太慢就自動降低解析度 ---------- */
  let visible = false, raf = 0, last = 0, slow = 0, dead = false
  function frame(now) {
    raf = 0
    if (dead || !visible || document.hidden) return
    const raw = (now - last) / 1000
    last = now
    draw(Math.min(raw, 0.05))
    slow = raw > 0.042 ? slow + 1 : Math.max(0, slow - 1)
    if (slow > 40 && dpr > 0.9) {
      dpr = Math.max(0.85, dpr * 0.8)
      renderer.setPixelRatio(dpr)
      renderer.setSize(W, H, false)
      slow = 0
    }
    raf = requestAnimationFrame(frame)
  }
  function kick() {
    if (raf || dead || !visible || document.hidden) return
    last = performance.now()
    raf = requestAnimationFrame(frame)
  }

  layout()
  readScroll()
  p = goal
  if (renderer.compileAsync) await renderer.compileAsync(scene, camera)
  draw(0)
  stage.classList.add('is-ready')

  const ro = new ResizeObserver(() => { layout(); readScroll(); if (!raf) draw(0) })
  ro.observe(stage)
  const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; readScroll(); kick() })
  io.observe(stage)
  window.addEventListener('scroll', readScroll, { passive: true })
  document.addEventListener('visibilitychange', kick)
  stage.addEventListener('pointermove', onMove)
  stage.addEventListener('pointerleave', onLeave)

  return function destroy() {
    dead = true
    cancelAnimationFrame(raf)
    ro.disconnect()
    io.disconnect()
    window.removeEventListener('scroll', readScroll)
    document.removeEventListener('visibilitychange', kick)
    stage.removeEventListener('pointermove', onMove)
    stage.removeEventListener('pointerleave', onLeave)
    scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose()
      if (o.material) {
        for (const k of ['map', 'emissiveMap']) if (o.material[k]) o.material[k].dispose()
        o.material.dispose()
      }
    })
    if (scene.environment) scene.environment.dispose()
    pmrem.dispose()
    renderer.dispose()
  }
}
