// 首頁「鍛造一把劍」捲動 3D 動畫（three.js，模型全部由程式產生）。
// 運鏡架構改自零件開發鋪沒採用的捲動動畫。
// 區塊釘住畫面，捲動進度 p（0→1）控制：鐵條打成劍身 → 鑽進爐口、穿過火焰 → 裝上護手、握柄、劍首 → 附魔。
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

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

// 連續工作超過約 10 毫秒就讓出主執行緒，準備 3D 時頁面仍能捲動、點按
let sliceStart = 0
async function breathe() {
  if (performance.now() - sliceStart < 10) return
  await new Promise((r) => setTimeout(r))
  sliceStart = performance.now()
}

export async function createForgeScene({ section, stage, canvas, onTooSlow }) {
  const small = window.matchMedia('(max-width: 768px)').matches
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  let dpr = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75)
  renderer.setPixelRatio(dpr)
  renderer.toneMapping = THREE.ACESFilmicToneMapping

  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  // 金屬反射用的攝影棚：暗室裡幾道長條燈，鋼面才會有俐落的明暗
  const studio = new THREE.Scene()
  studio.background = new THREE.Color(0x0b0807)
  const strip = (color, power, w, h, x, y, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }))
    m.position.set(x, y, z)
    m.lookAt(0, 0, 0)
    studio.add(m)
  }
  strip(0xfff1dc, 9, 5, 1.2, 1, 6, 3)
  strip(0xdfeaff, 6, 1, 7, -7, 1, 3)
  strip(0xffe0b8, 5, 1.2, 6, 6, 1, 5)
  strip(0xff6a20, 5, 8, 2.5, 0, -1, -8)
  strip(0xb9cbe6, 3.2, 6, 3, 0, 2, 9)
  scene.environment = pmrem.fromScene(studio, 0.02).texture
  scene.environmentIntensity = 0.55
  studio.traverse((o) => { if (o.geometry) { o.geometry.dispose(); o.material.dispose() } })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  scene.background = new THREE.Color()
  scene.fog = new THREE.Fog(0x000000, 10, 30)
  const camera = new THREE.PerspectiveCamera(35, 2, 0.1, 90)

  const key = new THREE.DirectionalLight(0xffe2c4, 1.3)
  key.position.set(4, 8, 7)
  key.castShadow = true
  key.shadow.mapSize.setScalar(small ? 512 : 1024)
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 22 })
  key.shadow.bias = -0.0006
  key.shadow.normalBias = 0.02
  const rim = new THREE.DirectionalLight(0xff6a2a, 2.2)
  rim.position.set(-6, 2, -5)
  const fire = new THREE.PointLight(0xff7a2a, 30, 14)
  fire.position.set(0, 1.3, 1.2)
  const arcane = new THREE.PointLight(0x5ab4ff, 0, 16)
  // 爐火：從後方照亮鐵砧與石牆
  const blaze = new THREE.PointLight(0xff8c48, 0, 18, 1.6)
  blaze.position.set(0, 0.9, -3.2)
  scene.add(key, rim, fire, arcane, blaze)

  const metal = (color, metalness, roughness, extra) => new THREE.MeshStandardMaterial({ color, metalness, roughness, ...extra })
  const mat = {
    iron: metal(0x4a4541, 0.85, 0.5),
    brass: metal(0xc99b52, 0.9, 0.3),
    wood: metal(0x4b2e1a, 0, 0.85),
    gem: metal(0x1b3a66, 0.2, 0.12, { emissive: 0x4aa8ff, emissiveIntensity: 0 })
  }

  /* ---------- 程式產生的材質紋理 ---------- */
  // 可無縫拼接的雜訊，給石頭、鋼材、木頭共用
  const NN = 256
  const noise = new Float32Array(NN * NN)
  for (let o = 0, amp = 0.5, cells = 4; o < 5; o++, amp *= 0.5, cells *= 2) {
    const g = Float32Array.from({ length: cells * cells }, () => Math.random())
    for (let y = 0; y < NN; y++) {
      for (let x = 0; x < NN; x++) {
        const fx = (x / NN) * cells, fy = (y / NN) * cells
        const x0 = fx | 0, y0 = fy | 0
        const tx = smooth(fx - x0), ty = smooth(fy - y0)
        const x1 = (x0 + 1) % cells, y1 = (y0 + 1) % cells
        noise[y * NN + x] += amp * lerp(lerp(g[y0 * cells + x0], g[y0 * cells + x1], tx), lerp(g[y1 * cells + x0], g[y1 * cells + x1], tx), ty)
      }
    }
  }
  const n2 = (u, v) => noise[(((v * NN) | 0) & 255) * NN + (((u * NN) | 0) & 255)]
  // fn(u, v) 回傳 [r, g, b]（0–255）
  async function pixelTexture(w, h, fn, { color = false, rx = 1, ry = 1 } = {}) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    const ctx = c.getContext('2d')
    const img = ctx.createImageData(w, h)
    const d = img.data
    for (let y = 0, i = 0; y < h; y++) {
      if (y % 16 === 0) await breathe()
      for (let x = 0; x < w; x++) {
        const v = fn(x / w, 1 - y / h)
        d[i++] = v[0]; d[i++] = v[1]; d[i++] = v[2]; d[i++] = 255
      }
    }
    ctx.putImageData(img, 0, 0)
    const tex = new THREE.CanvasTexture(c)
    tex.anisotropy = 4
    tex.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping
    tex.repeat.set(rx, ry)
    return tex
  }
  const grey = (v) => [v, v, v]
  const rockTex = await pixelTexture(256, 256, (u, v) => grey(60 + 190 * n2(u, v)), { color: true })
  const rockBump = await pixelTexture(256, 256, (u, v) => grey(255 * n2(u * 2, v * 2)))
  const ironRough = await pixelTexture(256, 256, (u, v) => grey(95 + 150 * n2(u, v)))
  const woodTex = await pixelTexture(256, 256, (u, v) => {
    const g = 0.5 + 0.5 * Math.sin((u * 14 + n2(u, v * 0.25) * 5) * 6.283)
    return [92 + 46 * g, 56 + 30 * g, 30 + 18 * g]
  }, { color: true })
  Object.assign(mat.iron, { roughnessMap: ironRough, bumpMap: rockBump, bumpScale: 0.6, roughness: 1 })
  Object.assign(mat.wood, { map: woodTex, bumpMap: woodTex, bumpScale: 1.5, color: new THREE.Color(0xffffff) })

  sliceStart = 0
  await breathe()
  const m4 = new THREE.Matrix4(), v3 = new THREE.Vector3(), e3 = new THREE.Euler(), q4 = new THREE.Quaternion(), s3 = new THREE.Vector3(), c3 = new THREE.Color()
  const rnd = (a) => (Math.random() - 0.5) * a
  function instances(geo, material, list) {
    const mesh = new THREE.InstancedMesh(geo, material, list.length)
    list.forEach((o, i) => {
      mesh.setMatrixAt(i, m4.compose(v3.set(o.x, o.y, o.z), q4.setFromEuler(e3.set(o.rx || 0, o.ry || 0, o.rz || 0)), s3.set(o.sx, o.sy, o.sz)))
      mesh.setColorAt(i, c3.setHSL(o.h ?? 0.07, o.s ?? 0.12, o.l))
    })
    return mesh
  }

  sliceStart = 0
  await breathe()
  /* ---------- 鍛造爐：磚砌爐身、拱形爐口、爐台、木橫樑、往上收的煙罩 ---------- */
  const MOUTH_Y = 1.2, WALL_Z = -4.8, EXIT_Z = -25
  const ARCH_R = 2.3, FLOOR_Y = -0.75, SPRING_Y = 1 // 拱口：半寬、爐床高度、起拱高度
  const BODY_X = 3.75, MANTEL_Y = 3.95
  const archEdge = (y, r = ARCH_R) => (y < FLOOR_Y ? 0 : y < SPRING_Y ? r : Math.sqrt(Math.max(0, r * r - (y - SPRING_Y) ** 2)))
  const furnace = new THREE.Group()
  const stoneMat = metal(0xffffff, 0, 0.95, { map: rockTex, bumpMap: rockBump, bumpScale: 4 })
  const block = new RoundedBoxGeometry(1, 1, 1, 2, 0.09)
  const stones = []
  // 一皮一皮往上砌；gap(y) 是中間要留空的半寬
  function courses(y0, y1, half, gap, z, depth, [hMin, hMax], [wMin, wMax], tone) {
    for (let r = 0, y = y0; y < y1 - 0.05; r++) {
      const h = Math.min(hMin + Math.random() * (hMax - hMin), y1 - y)
      const edge = half(y + h / 2)
      const g = gap(y, y + h)
      for (let x = -edge - (r % 2) * wMin * 0.5; x < edge;) {
        const w = wMin + Math.random() * (wMax - wMin)
        const l = Math.max(x, -edge), e = Math.min(x + w, edge)
        for (const [a, b] of g ? [[l, Math.min(e, -g)], [Math.max(l, g), e]] : [[l, e]]) {
          if (b - a > 0.1) stones.push({ x: (a + b) / 2, y: y + h / 2, z: z(y) + rnd(0.07), sx: (b - a) * 0.97, sy: h * 0.94, sz: depth, rz: rnd(0.012), ...tone() })
        }
        x += w
      }
      y += h
    }
  }
  // 後方的暗色石牆
  courses(-3.35, 9, () => 13, () => BODY_X - 0.2, () => WALL_Z - 1.1, 0.9, [0.55, 0.8], [0.8, 1.6], () => ({ h: 0.08, s: 0.08, l: 0.11 + Math.random() * 0.08 }))
  // 爐身
  const opening = (a, b) => (b < FLOOR_Y - 0.02 ? 0 : Math.min(archEdge(a, ARCH_R + 0.5), archEdge(b, ARCH_R + 0.5)))
  courses(-3.35, MANTEL_Y, () => BODY_X, opening, () => WALL_Z - 0.35, 1.6, [0.36, 0.46], [0.6, 1.05], () => ({ h: 0.045, s: 0.3, l: 0.17 + Math.random() * 0.11 }))
  // 煙罩：從橫樑往上收窄，並往後退
  courses(MANTEL_Y + 0.4, 9.5, (y) => lerp(3.3, 1.35, clamp((y - MANTEL_Y - 0.4) / 3)), () => 0, (y) => WALL_Z - 0.45 - clamp((y - MANTEL_Y) / 3) * 0.5, 1.3, [0.36, 0.46], [0.55, 0.95], () => ({ h: 0.05, s: 0.22, l: 0.14 + Math.random() * 0.09 }))
  // 拱石：放射狀排列，正中一塊拱心石；兩側是直立的門柱石
  const NV = 15
  for (let i = 0; i < NV; i++) {
    const a = ((i + 0.5) / NV) * Math.PI
    const mid = i === (NV - 1) / 2
    const R = ARCH_R + (mid ? 0.4 : 0.31)
    stones.push({ x: Math.cos(a) * R, y: SPRING_Y + Math.sin(a) * R, z: WALL_Z + (mid ? 0.32 : 0.2), sx: mid ? 0.92 : 0.64, sy: mid ? 0.62 : 0.52, sz: 1.2, rz: a, h: 0.09, s: 0.16, l: 0.3 + Math.random() * 0.08 })
  }
  for (const side of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      const h = (SPRING_Y - FLOOR_Y) / 4
      stones.push({ x: side * (ARCH_R + 0.31), y: FLOOR_Y + h * (k + 0.5), z: WALL_Z + 0.2, sx: k % 2 ? 0.64 : 0.74, sy: h * 0.95, sz: 1.2, h: 0.09, s: 0.16, l: 0.28 + Math.random() * 0.08 })
    }
  }
  // 爐台：伸出來的厚石板
  for (let i = 0; i < 5; i++) stones.push({ x: -3.36 + i * 1.68, y: FLOOR_Y - 0.17, z: WALL_Z + 0.75, sx: 1.65, sy: 0.32, sz: 2.1, h: 0.09, s: 0.12, l: 0.27 + Math.random() * 0.06 })
  const wall = instances(block, stoneMat, stones)
  wall.receiveShadow = true
  wall.frustumCulled = false
  const archPath = (path, r, floor) => {
    path.moveTo(-r, floor)
    path.lineTo(r, floor)
    path.lineTo(r, SPRING_Y)
    path.absarc(0, SPRING_Y, r, 0, Math.PI, false)
    path.lineTo(-r, floor)
    return path
  }
  const backing = new THREE.Shape()
  backing.moveTo(-15, -4); backing.lineTo(15, -4); backing.lineTo(15, 10); backing.lineTo(-15, 10); backing.closePath()
  backing.holes.push(archPath(new THREE.Path(), ARCH_R + 0.1, FLOOR_Y))
  const mortar = new THREE.Mesh(new THREE.ShapeGeometry(backing, 48), metal(0x0f0a07, 0, 1))
  mortar.position.z = WALL_Z - 0.9
  // 木橫樑，用鐵箍固定
  const mantel = new THREE.Mesh(new RoundedBoxGeometry(8.3, 0.46, 2, 3, 0.06), mat.wood)
  mantel.position.set(0, MANTEL_Y + 0.2, WALL_Z - 0.05)
  furnace.add(mantel)
  for (const x of [-3.3, 3.3]) {
    const strap = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.54, 2.08, 2, 0.03), mat.iron)
    strap.position.set(x, MANTEL_Y + 0.2, WALL_Z - 0.05)
    furnace.add(strap)
  }
  // 風箱：上下兩片木板夾著皮革摺，隨節奏開合
  const bellows = new THREE.Group()
  const plank = new THREE.Shape()
  plank.moveTo(-1.35, -0.12)
  plank.bezierCurveTo(-0.6, -0.2, -0.3, -0.85, 0.5, -0.85)
  plank.bezierCurveTo(1.2, -0.85, 1.2, 0.85, 0.5, 0.85)
  plank.bezierCurveTo(-0.3, 0.85, -0.6, 0.2, -1.35, 0.12)
  plank.closePath()
  const leaf = (depth) => new THREE.ExtrudeGeometry(plank, { depth, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 14 })
  const boardGeo = leaf(0.07), pleatGeo = leaf(0.03)
  const hide = metal(0x54301b, 0, 0.75, { bumpMap: rockBump, bumpScale: 1.5 })
  const folds = Array.from({ length: 9 }, (_, i) => {
    const board = i === 0 || i === 8
    const pivot = new THREE.Group()
    const m = new THREE.Mesh(board ? boardGeo : pleatGeo, board ? mat.wood : hide)
    m.rotation.x = -Math.PI / 2
    m.position.x = 1.35
    if (!board) m.scale.set(i % 2 ? 0.9 : 0.98, i % 2 ? 0.86 : 0.98, 1)
    pivot.add(m)
    bellows.add(pivot)
    return pivot
  })
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.13, 1, 16), mat.iron)
  nozzle.rotation.z = Math.PI / 2
  nozzle.position.x = -0.4
  bellows.add(nozzle)
  bellows.position.set(4.75, -1.1, WALL_Z + 1.5)
  bellows.rotation.y = -0.25
  const trestle = new THREE.Mesh(new RoundedBoxGeometry(1.7, 2, 1.1, 2, 0.05), mat.wood)
  trestle.position.set(6.3, -2.35, WALL_Z + 1.8)
  furnace.add(bellows, trestle)
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(36, 20), metal(0x5a4a3c, 0, 0.9, { map: await pixelTexture(256, 256, (u, v) => grey(50 + 170 * n2(u, v)), { color: true, rx: 5, ry: 4 }), bumpMap: rockBump, bumpScale: 3 }))
  ground.rotation.x = -Math.PI / 2
  ground.position.set(0, -3.35, 4)
  ground.receiveShadow = true
  furnace.add(wall, mortar, ground)
  scene.add(furnace)

  sliceStart = 0
  await breathe()
  // 爐膛：拱形磚道，磚縫透出火光
  const hearth = new THREE.Group()
  const bricks = []
  const jamb = SPRING_Y - FLOOR_Y
  const span = jamb * 2 + Math.PI * ARCH_R
  const perRing = 22
  for (let r = 0, z = WALL_Z - 0.6; z > EXIT_Z; r++, z -= 0.72) {
    for (let i = 0; i < perRing; i++) {
      const d = ((i + (r % 2) * 0.5) / perRing) * span
      const R = ARCH_R + 0.22 + rnd(0.06)
      const o = { z, sx: 0.42, sy: (span / perRing) * 1.02, sz: 0.67, h: 0.04, s: 0.35, l: 0.15 + Math.random() * 0.13 }
      if (d < jamb) Object.assign(o, { x: R, y: FLOOR_Y + d, rz: 0 })
      else if (d > span - jamb) Object.assign(o, { x: -R, y: FLOOR_Y + span - d, rz: 0 })
      else {
        const a = (d - jamb) / ARCH_R
        Object.assign(o, { x: Math.cos(a) * R, y: SPRING_Y + Math.sin(a) * R, rz: a })
      }
      bricks.push(o)
    }
  }
  const brickMesh = instances(block, metal(0xffffff, 0, 0.9, { map: rockTex, bumpMap: rockBump, bumpScale: 3, emissive: 0xff3a08, emissiveIntensity: 0.02 }), bricks)
  const seamGeo = new THREE.ExtrudeGeometry(archPath(new THREE.Shape(), ARCH_R + 0.32, FLOOR_Y - 0.12), { depth: WALL_Z - 0.4 - EXIT_Z, bevelEnabled: false, curveSegments: 32 })
  const seam = new THREE.Mesh(seamGeo, [new THREE.MeshBasicMaterial({ visible: false }), new THREE.MeshBasicMaterial({ color: 0xff5410, side: THREE.BackSide })])
  seam.position.z = EXIT_Z
  const coalMat = metal(0x15100d, 0, 1, { flatShading: true, emissive: 0xffffff, emissiveMap: await pixelTexture(128, 128, (u, v) => {
    const k = Math.pow(clamp((n2(u, v) - 0.4) * 3.4), 1.4)
    return [255 * k, 105 * k * k, 18 * k * k * k]
  }, { color: true }) })
  const coals = Array.from({ length: small ? 260 : 460 }, () => {
    const x = rnd(4.3), s = 0.16 + Math.random() * 0.22
    return { x, y: FLOOR_Y + 0.05 + Math.random() * 0.3 * (1.25 - Math.abs(x) / 2.6), z: lerp(WALL_Z + 0.75, EXIT_Z + 0.5, Math.random()), sx: s, sy: s * 0.85, sz: s, rx: rnd(6), ry: rnd(6), rz: rnd(6), l: 0.6 }
  })
  const coalMesh = instances(new THREE.IcosahedronGeometry(1, 0), coalMat, coals)
  hearth.add(brickMesh, seam, coalMesh)
  scene.add(hearth)

  // 火焰：一片片面向鏡頭的雜訊火舌；太靠近鏡頭時淡出，不會糊住畫面
  const flameU = { t: { value: 0 }, power: { value: 1 } }
  const flameMat = new THREE.ShaderMaterial({
    uniforms: flameU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `
      attribute float seed; varying vec2 vUv; varying float vSeed; varying float vFade;
      void main() {
        vUv = uv; vSeed = seed;
        vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        vFade = smoothstep(1.0, 4.0, -mv.z);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform float t; uniform float power; varying vec2 vUv; varying float vSeed; varying float vFade;
      float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p) { return n(p) * 0.55 + n(p * 2.1 + 7.0) * 0.3 + n(p * 4.3 + 3.0) * 0.15; }
      void main() {
        vec2 p = vUv; float y = p.y;
        float w = fbm(vec2(p.x * 3.0 + vSeed * 17.0, y * 2.2 - t * 1.5 - vSeed * 9.0));
        float x = (p.x - 0.5) * 2.0 + (w - 0.5) * 1.1 * y;
        float body = 1.0 - abs(x) / mix(0.75, 0.12, y);
        float f = clamp(body * 1.3 + (w - 0.55) * 1.7 - y * 0.75, 0.0, 1.0);
        f *= smoothstep(0.0, 0.12, y) * smoothstep(1.0, 0.75, y);
        vec3 c = mix(vec3(0.75, 0.07, 0.0), vec3(1.0, 0.36, 0.04), smoothstep(0.05, 0.45, f));
        c = mix(c, vec3(1.0, 0.82, 0.42), smoothstep(0.45, 0.95, f));
        gl_FragColor = vec4(c * f * 1.25 * power * vFade, 1.0);
      }`
  })
  const flameGeo = new THREE.PlaneGeometry(1, 1)
  flameGeo.translate(0, 0.5, 0)
  const NF = small ? 22 : 40
  flameGeo.setAttribute('seed', new THREE.InstancedBufferAttribute(Float32Array.from({ length: NF }, () => Math.random()), 1))
  const flames = instances(flameGeo, flameMat, Array.from({ length: NF }, (_, i) => {
    const x = rnd(3.6)
    const k = i < NF * 0.4 ? Math.random() * 0.12 : Math.random()
    return { x, y: FLOOR_Y + 0.02, z: lerp(WALL_Z - 0.3, EXIT_Z + 1, k), sx: 1.2 + Math.random() * 1.1, sy: 1.5 + Math.random() * 1.9, sz: 1, l: 1 }
  }))
  flames.frustumCulled = false
  hearth.add(flames)

  sliceStart = 0
  await breathe()
  /* ---------- 鐵砧 ---------- */
  const workshop = new THREE.Group()
  const prof = new THREE.Shape()
  prof.moveTo(-1.45, 0); prof.lineTo(1.5, 0); prof.lineTo(1.5, -0.3)
  prof.bezierCurveTo(0.95, -0.42, 0.55, -0.55, 0.5, -0.95)
  prof.bezierCurveTo(0.52, -1.2, 0.75, -1.32, 1.05, -1.42)
  prof.lineTo(1.05, -1.62); prof.lineTo(-1.05, -1.62); prof.lineTo(-1.05, -1.42)
  prof.bezierCurveTo(-0.75, -1.32, -0.52, -1.2, -0.5, -0.95)
  prof.bezierCurveTo(-0.55, -0.62, -1, -0.55, -1.45, -0.5)
  prof.closePath()
  const anvilGeo = new THREE.ExtrudeGeometry(prof, { depth: 0.8, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.045, bevelSegments: 4, curveSegments: 16 })
  const body = new THREE.Mesh(anvilGeo, mat.iron)
  body.position.set(0, -0.045, -0.4)
  // 砧面磨得比較亮
  const face = new THREE.Mesh(new RoundedBoxGeometry(2.95, 0.05, 0.8, 2, 0.02), metal(0x8d8884, 0.95, 1, { roughnessMap: ironRough }))
  face.position.set(0.02, -0.015, 0)
  // 砧角：往上微翹、收尖
  const horn = new THREE.Mesh(new THREE.LatheGeometry([[0.36, 0], [0.345, 0.3], [0.3, 0.65], [0.225, 1], [0.13, 1.3], [0.05, 1.5], [0, 1.55]].map(([r, y]) => new THREE.Vector2(r, y)), 32), mat.iron)
  horn.rotation.z = Math.PI / 2 - 0.06
  horn.position.set(-1.44, -0.4, 0)
  const stump = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.42, 1.75, 40), mat.wood)
  stump.position.y = -2.52
  workshop.add(body, face, horn, stump)
  for (const y of [-2, -3.02]) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(1.31 - (y + 2) * 0.1, 1.325 - (y + 2) * 0.1, 0.16, 48, 1, true), mat.iron)
    band.position.y = y
    workshop.add(band)
  }
  scene.add(workshop)

  sliceStart = 0
  await breathe()
  /* ---------- 鐵鎚：站徽 LOGO 上那把槌子的立體版 ---------- */
  // 座標直接取自 LOGO 描圖（1200 見方），LX／LY 換算成模型尺寸；柄頂朝 +y、裂紋打擊面朝 +x
  const HIT_X = 0.35, GRIP = 2.05
  const LS = 1.18 / 515
  const LX = (x) => (x - 612) * LS, LY = (y) => (457 - y) * LS
  const HEAD_FACE = LX(870)
  const hs = new THREE.Shape()
  hs.moveTo(LX(355), LY(302))
  hs.bezierCurveTo(LX(440), LY(318), LX(520), LY(346), LX(612), LY(346))
  hs.bezierCurveTo(LX(680), LY(346), LX(730), LY(330), LX(775), LY(308))
  hs.lineTo(LX(870), LY(330)); hs.lineTo(LX(870), LY(598)); hs.lineTo(LX(775), LY(610))
  hs.bezierCurveTo(LX(730), LY(590), LX(680), LY(570), LX(600), LY(570))
  hs.bezierCurveTo(LX(530), LY(570), LX(470), LY(590), LX(420), LY(612))
  hs.lineTo(LX(355), LY(578)); hs.closePath()
  const engraved = [
    [[372, 330], [492, 352], [432, 412], [372, 418], [372, 330]], [[390, 348], [452, 360], [424, 390], [390, 396], [390, 348]],
    [[372, 505], [428, 505], [500, 572], [425, 598], [372, 574], [372, 505]], [[390, 526], [424, 526], [454, 562], [420, 580], [390, 566], [390, 526]],
    [[355, 436], [440, 436], [530, 350]], [[355, 465], [462, 465], [580, 350]], [[355, 488], [458, 488], [560, 572]],
    [[625, 350], [505, 446], [635, 566]], [[660, 350], [545, 458], [672, 566]], [[700, 344], [583, 448], [715, 578]], [[765, 322], [610, 452], [770, 596]],
    [[765, 350], [678, 416], [765, 506], [765, 350]], [[752, 384], [706, 417], [752, 464], [752, 384]],
    [[775, 306], [775, 612]],
    [[792, 322], [820, 350], [826, 402], [856, 432], [850, 490], [824, 512], [832, 560], [800, 604]], [[775, 404], [826, 420]], [[775, 522], [850, 494]], [[856, 432], [870, 428]]
  ]
  const engrave = (bg, line, width) => (ctx, w, h) => {
    if (typeof bg === 'string') { ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h) } else bg(ctx, w, h)
    ctx.strokeStyle = line
    ctx.lineWidth = width
    ctx.lineJoin = ctx.lineCap = 'round'
    for (const path of engraved) {
      ctx.beginPath()
      path.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](((x - 340) / 545) * w, ((y - 290) / 335) * h))
      ctx.stroke()
    }
  }
  // 擠出面的 uv 就是模型座標，換算回描圖範圍
  const toHead = (tex) => {
    tex.repeat.set(1 / (545 * LS), 1 / (335 * LS))
    tex.offset.set(-LX(340) / (545 * LS), -LY(625) / (335 * LS))
    return tex
  }
  const headMap = toHead(canvasTexture(1024, 630, engrave((ctx, w, h) => {
    ctx.drawImage(rockTex.image, 0, 0, w, h)
    ctx.fillStyle = 'rgba(128,124,122,.72)'
    ctx.fillRect(0, 0, w, h)
  }, '#e8b45e', 10)))
  const headBump = toHead(canvasTexture(1024, 630, engrave('#fff', '#000', 14)))
  headBump.colorSpace = THREE.NoColorSpace
  const headGeo = new THREE.ExtrudeGeometry(hs, { depth: 0.4, bevelEnabled: true, bevelThickness: 0.045, bevelSize: 0.03, bevelSegments: 4, curveSegments: 20 })
  headGeo.translate(0, 0, -0.2)
  const headSteel = metal(0x8b8580, 0.95, 1, { roughnessMap: ironRough, bumpMap: rockBump, bumpScale: 0.5 })
  const head = new THREE.Mesh(headGeo, [metal(0xffffff, 0.85, 0.42, { map: headMap, bumpMap: headBump, bumpScale: 5 }), headSteel])
  // 握柄：穿過槌頭，末端往一側外撇收尖
  const GY = (y) => LY(590) - ((y - 590) / 440) * (GRIP - 0.05)
  const shaft = new THREE.Shape()
  shaft.moveTo(LX(570), LY(400)); shaft.lineTo(LX(655), LY(400)); shaft.lineTo(LX(652), GY(640))
  shaft.bezierCurveTo(LX(640), GY(760), LX(640), GY(880), LX(662), GY(1030))
  shaft.lineTo(LX(560), GY(1030)); shaft.lineTo(LX(520), GY(985))
  shaft.bezierCurveTo(LX(575), GY(950), LX(580), GY(880), LX(576), GY(780))
  shaft.lineTo(LX(570), GY(640)); shaft.closePath()
  const shaftGeo = new THREE.ExtrudeGeometry(shaft, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.045, bevelSize: 0.02, bevelSegments: 5, curveSegments: 20 })
  shaftGeo.translate(0, 0, -0.05)
  const cap = new THREE.Mesh(new RoundedBoxGeometry(110 * LS, 150 * LS, 0.26, 4, 0.05), mat.iron)
  cap.position.set(LX(626), LY(285), 0)
  // 交叉纏帶
  const lace = canvasTexture(128, 256, (ctx, w, h) => {
    ctx.fillStyle = '#4a2817'
    ctx.fillRect(0, 0, w, h)
    ctx.lineWidth = 9
    for (const [c, o] of [['#1d0e07', 5], ['#a8703f', 0]]) {
      ctx.strokeStyle = c
      for (let i = -1; i < 4; i++) {
        ctx.beginPath()
        ctx.moveTo(0, i * 64 + o); ctx.lineTo(w, (i + 1) * 64 + o)
        ctx.moveTo(w, i * 64 + 26 + o); ctx.lineTo(0, i * 64 + 64 + o)
        ctx.stroke()
      }
    }
  })
  const binding = new THREE.Mesh(new RoundedBoxGeometry(0.235, 0.92, 0.235, 3, 0.04), metal(0xffffff, 0, 0.8, { map: lace, bumpMap: lace, bumpScale: 3 }))
  binding.position.set(LX(611), LY(590) - 0.46, 0)
  // 柄尾的爪印記號
  const claw = new THREE.MeshBasicMaterial({ color: 0xe8b45e, transparent: true, map: canvasTexture(64, 64, (ctx) => {
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 6
    ctx.lineCap = 'round'
    ctx.beginPath()
    for (const [a, b, c, d] of [[32, 60, 32, 8], [32, 40, 12, 18], [32, 40, 52, 18]]) { ctx.moveTo(a, b); ctx.lineTo(c, d) }
    ctx.stroke()
  }) })
  const hammer = new THREE.Group()
  const crafted = new THREE.Group()
  crafted.add(head, new THREE.Mesh(shaftGeo, mat.wood), cap, binding)
  for (const s of [-1, 1]) {
    const mark = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.16), claw)
    mark.position.set(LX(600), GY(985), s * 0.1)
    if (s < 0) mark.rotation.y = Math.PI
    crafted.add(mark)
  }
  // 轉成揮槌方向：打擊面朝下、握柄朝支點
  crafted.matrixAutoUpdate = false
  crafted.matrix.makeBasis(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(1, 0, 0)).setPosition(0, 0, -GRIP)
  hammer.add(crafted)
  hammer.rotation.order = 'YXZ'
  const SWING_Y = 1.08 // 從右側揮，刻紋那面朝鏡頭
  scene.add(hammer)

  sliceStart = 0
  await breathe()
  /* ---------- 劍：劍身沿 +Y，護手在原點。依中世紀騎士劍的比例 ---------- */
  const LEN = 3.7
  const FULLER = 0.68 // 血槽長度佔比
  const BAR = [1.05, 3] // 鐵條在劍身座標上的起訖
  // bar=true 時產生同樣頂點數的鐵條，兩者之間可以平順變形
  function bladeGeometry(bar = false) {
    const NY = 90, NX = 24
    const pos = [], uv = [], idx = []
    const width = (v) => {
      const w = lerp(0.172, 0.112, v)
      return v < 0.86 ? w : w * Math.sqrt(Math.max(0, 1 - Math.pow((v - 0.86) / 0.14, 2.2)))
    }
    for (const side of [1, -1]) {
      const base = pos.length / 3
      for (let j = 0; j <= NY; j++) {
        const v = Math.pow(j / NY, 0.9)
        const w = Math.max(width(v), 0.0008)
        const th = lerp(0.042, 0.02, v) * Math.min(1, w / 0.07)
        for (let i = 0; i <= NX; i++) {
          const k = (i / NX) * 2 - 1
          const a = Math.abs(k)
          // 刃口平磨、中段微凸
          let z = th * (a > 0.72 ? ((1 - a) / 0.28) * 0.62 : lerp(1, 0.62, Math.pow(a / 0.72, 1.7)))
          // 血槽：中央凹溝，往劍尖漸淺
          const depth = 0.02 * (1 - smooth(clamp((v - FULLER + 0.12) / 0.12)))
          z -= depth * (1 - smooth(clamp((a - 0.2) / 0.14)))
          if (j === 0 || j === NY) z = 0
          if (bar) {
            // 短而厚的方料，表面坑坑疤疤
            const end = j === 0 || j === NY ? 0 : 1
            const dent = 1 + (n2(k * 0.3 + 0.5, v * 1.7) - 0.5) * 0.16
            pos.push(k * 0.2 * dent * side, lerp(BAR[0], BAR[1], v), 0.135 * Math.pow(1 - Math.pow(a, 9), 1 / 5) * dent * end * side)
          } else pos.push(k * w * side, v * LEN, z * side)
          uv.push((k + 1) / 2, v)
        }
      }
      for (let j = 0; j < NY; j++) {
        for (let i = 0; i < NX; i++) {
          const a = base + j * (NX + 1) + i
          idx.push(a, a + 1, a + NX + 2, a, a + NX + 2, a + NX + 1)
        }
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    g.setIndex(idx)
    g.computeVertexNormals()
    return g
  }
  // 鋼材：淡淡的摺疊鍛紋與打磨痕
  const steelMap = await pixelTexture(128, 1024, (u, v) => {
    const fold = Math.sin((v * 26 + n2(u * 0.5, v * 2) * 5 + u * 1.5) * 6.283)
    const l = 196 + fold * 5 + (n2(u, v * 6) - 0.5) * 16
    return [l, l + 1, l + 4]
  }, { color: true })
  const steelRough = await pixelTexture(128, 1024, (u, v) => {
    const edge = Math.abs(u * 2 - 1) > 0.72 ? -22 : 0 // 刃口磨得更亮
    return grey(76 + edge + (n2(u * 0.12, v * 9) - 0.5) * 34 + (n2(u, v * 3) - 0.5) * 24)
  })
  // 紅熱：敲打處最亮，往護手降溫，表面帶一點氧化皮
  const heatMap = await pixelTexture(64, 512, (u, v) => {
    const spot = Math.exp(-Math.pow((v - 0.56) / 0.3, 2))
    const k = clamp(spot * 1.02 + 0.06 * v - Math.max(0, n2(u * 0.7, v * 3) - 0.5) * 0.8)
    return [255 * Math.min(1, k * 1.5), 190 * Math.pow(k, 1.9), 80 * Math.pow(k, 4)]
  }, { color: true })
  const bladeMat = metal(0xffffff, 1, 1, { map: steelMap, roughnessMap: steelRough, emissive: 0xffffff, emissiveMap: heatMap, emissiveIntensity: 0, envMapIntensity: 1.5 })
  const hiltMat = metal(0xc9c2b8, 0.9, 1, { roughnessMap: steelRough, envMapIntensity: 1.3 })
  const sword = new THREE.Group()
  const bladeGeo = bladeGeometry()
  const barGeo = bladeGeometry(true)
  bladeGeo.morphAttributes.position = [barGeo.attributes.position]
  bladeGeo.morphAttributes.normal = [barGeo.attributes.normal]
  const blade = new THREE.Mesh(bladeGeo, bladeMat)
  blade.frustumCulled = false
  sword.add(blade)
  // 柄舌：從劍身抽出來的細桿，之後護手、握柄、劍首依序套上去
  const tangMat = metal(0x8a8580, 0.9, 1, { roughnessMap: ironRough, emissive: 0xffffff, emissiveMap: await pixelTexture(64, 256, (u, v) => {
    const k = clamp(0.25 + 0.45 * v - Math.max(0, n2(u, v * 2) - 0.45) * 1.1)
    return [255 * k, 80 * k * k, 10 * k * k]
  }, { color: true }), emissiveIntensity: 0 })
  const tangGeo = new THREE.CylinderGeometry(0.075, 0.045, 1.4, 4, 1)
  tangGeo.rotateY(Math.PI / 4)
  tangGeo.translate(0, -0.7, 0)
  tangGeo.scale(1, 1, 0.42)
  const tang = new THREE.Mesh(tangGeo, tangMat)
  sword.add(tang)
  const guardPart = new THREE.Group(), gripPart = new THREE.Group(), pommelPart = new THREE.Group()
  const parts = [guardPart, gripPart, pommelPart]
  sword.add(...parts)

  // 護手：兩端往劍尖微彎、末端外擴
  const gs = new THREE.Shape()
  gs.moveTo(0, -0.085)
  gs.bezierCurveTo(0.25, -0.085, 0.45, -0.05, 0.66, 0.045)
  gs.quadraticCurveTo(0.74, 0.1, 0.7, 0.2)
  gs.quadraticCurveTo(0.6, 0.17, 0.54, 0.115)
  gs.bezierCurveTo(0.4, 0.05, 0.28, 0.045, 0.19, 0.085)
  gs.lineTo(-0.19, 0.085)
  gs.bezierCurveTo(-0.28, 0.045, -0.4, 0.05, -0.54, 0.115)
  gs.quadraticCurveTo(-0.6, 0.17, -0.7, 0.2)
  gs.quadraticCurveTo(-0.74, 0.1, -0.66, 0.045)
  gs.bezierCurveTo(-0.45, -0.05, -0.25, -0.085, 0, -0.085)
  const guardGeo = new THREE.ExtrudeGeometry(gs, { depth: 0.075, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.028, bevelSegments: 6, curveSegments: 20 })
  guardGeo.translate(0, 0, -0.0375)
  guardPart.add(new THREE.Mesh(guardGeo, hiltMat))

  // 握柄：木芯纏皮革，中段微鼓
  const wrap = await pixelTexture(64, 512, (u, v) => {
    const s = (v * 13 + u) % 1
    return grey(255 * (0.25 + 0.75 * Math.pow(Math.sin(s * Math.PI), 0.45)) - 40 * n2(u, v * 4))
  })
  const grip = new THREE.Mesh(
    new THREE.LatheGeometry([[0.07, 0], [0.078, 0.18], [0.088, 0.45], [0.08, 0.75], [0.068, 0.98]].map(([r, y]) => new THREE.Vector2(r, y)), 28),
    metal(0x4a2413, 0, 0.62, { bumpMap: wrap, bumpScale: 6, map: wrap })
  )
  grip.scale.z = 0.8
  grip.position.y = -1.08
  gripPart.add(grip)
  for (const y of [-0.115, -1.06]) {
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.076, 0.022, 12, 32), mat.brass)
    collar.rotation.x = Math.PI / 2
    collar.scale.y = 0.85
    collar.position.y = y
    gripPart.add(collar)
  }
  // 輪形柄頭，兩面鑲寶石
  const pommel = new THREE.Mesh(new THREE.LatheGeometry([[0, -0.085], [0.09, -0.085], [0.1, -0.07], [0.16, -0.055], [0.19, -0.03], [0.19, 0.03], [0.16, 0.055], [0.1, 0.07], [0.09, 0.085], [0, 0.085]].map(([r, y]) => new THREE.Vector2(r, y)), 48), hiltMat)
  pommel.rotation.x = Math.PI / 2
  pommel.position.y = -1.25
  const peen = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 10), mat.brass)
  peen.position.y = -1.44
  pommelPart.add(pommel, peen)
  for (const s of [-1, 1]) {
    const gem = new THREE.Mesh(new THREE.SphereGeometry(0.075, 24, 12), mat.gem)
    gem.scale.z = 0.45
    gem.position.set(0, -1.25, s * 0.08)
    pommelPart.add(gem)
  }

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
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 2), runeMat)
    m.position.set(0, 1.42, s * 0.036)
    if (s < 0) m.rotation.y = Math.PI
    m.rotation.z = Math.PI // 劍尖朝下時符文是正的
    sword.add(m)
  }
  scene.add(sword)
  // 火鉗：夾著鐵條尾端
  const tongs = new THREE.Group()
  for (const s of [-1, 1]) {
    const arm = new THREE.CatmullRomCurve3([[0.34, 0.05, 0.17], [0.1, 0.06, 0.19], [-0.12, 0.05, 0.13], [-0.34, 0.02, 0], [-0.7, 0, -0.1], [-1.7, -0.02, -0.2], [-3, -0.05, -0.26]].map(([x, y, z]) => new THREE.Vector3(x, y + s * 0.012, z * s)))
    tongs.add(new THREE.Mesh(new THREE.TubeGeometry(arm, 40, 0.042, 10), mat.iron))
  }
  const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.16, 16), mat.iron)
  rivet.position.set(-0.34, 0.02, 0)
  tongs.add(rivet)
  scene.add(tongs)
  for (const g of [workshop, hammer, sword, tongs]) {
    g.traverse((o) => { if (o.isMesh && o.material !== runeMat) o.castShadow = o.receiveShadow = true })
  }

  sliceStart = 0
  await breathe()
  /* ---------- 附魔：刻著魔法陣的石台、石英晶簇、立石 ---------- */
  const END_Z = -36
  const DAIS_Y = -2
  const DAIS_R = 4.3
  const shrine = new THREE.Group()
  shrine.position.set(0, DAIS_Y, END_Z)
  scene.add(shrine)

  // 線稿同時拿來做凹痕（bump）、溝槽底光（emissive）與溢出的光暈
  const circleCanvas = magicCircleTexture().image
  const CS = small ? 512 : 1024
  const carve = document.createElement('canvas')
  carve.width = carve.height = CS
  const cx2 = carve.getContext('2d')
  cx2.fillStyle = '#000'
  cx2.fillRect(0, 0, CS, CS)
  cx2.drawImage(circleCanvas, CS * 0.05, CS * 0.05, CS * 0.9, CS * 0.9)
  const line = cx2.getImageData(0, 0, CS, CS).data
  const lineAt = (u, v) => line[((((1 - v) * (CS - 1)) | 0) * CS + ((u * (CS - 1)) | 0)) * 4] / 255
  // 石面：雜訊、細裂縫，溝槽凹下去而且比較暗
  const crack = (u, v) => clamp(1 - Math.abs(n2(u * 0.9, v * 0.9) - 0.5) * 70)
  const slabMap = await pixelTexture(CS, CS, (u, v) => {
    const l = (70 + 120 * n2(u * 3, v * 3) + 40 * (n2(u, v) - 0.5)) * (1 - 0.65 * lineAt(u, v)) * (1 - 0.55 * crack(u, v))
    return [l, l * 1.01, l * 1.05]
  }, { color: true })
  const slabBump = await pixelTexture(CS, CS, (u, v) => grey(clamp(0.55 + 0.45 * n2(u * 4, v * 4) - 0.75 * lineAt(u, v) - 0.4 * crack(u, v)) * 255))
  const slabGlow = await pixelTexture(CS, CS, (u, v) => {
    const k = Math.pow(lineAt(u, v), 1.6) * (0.35 + 0.9 * n2(u * 2, v * 2))
    return [90 * k, 190 * k, 255 * Math.min(1, k * 1.1)]
  }, { color: true })
  const slabMat = metal(0x8f949c, 0, 0.88, { map: slabMap, bumpMap: slabBump, bumpScale: 7, emissive: 0xffffff, emissiveMap: slabGlow, emissiveIntensity: 0 })
  const slab = new THREE.Mesh(new THREE.CircleGeometry(DAIS_R, 96), slabMat)
  slab.rotation.x = -Math.PI / 2
  slab.receiveShadow = true
  const rockMat = metal(0x6d727b, 0, 0.95, { map: rockTex, bumpMap: rockBump, bumpScale: 5 })
  shrine.add(slab)
  // 石台分兩階，邊緣是一塊塊砌石
  const rimStones = []
  for (const [R, y, n, h] of [[DAIS_R + 0.18, -0.2, 34, 0.42], [DAIS_R + 0.85, -0.55, 38, 0.4]]) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2
      rimStones.push({ x: Math.cos(a) * R, y: y + rnd(0.05), z: Math.sin(a) * R, sx: 0.8, sy: h, sz: ((Math.PI * 2 * R) / n) * 0.96, ry: -a + rnd(0.05), rz: rnd(0.04), h: 0.6, s: 0.06, l: 0.42 + Math.random() * 0.2 })
    }
  }
  shrine.add(instances(block, metal(0xffffff, 0, 0.95, { map: rockTex, bumpMap: rockBump, bumpScale: 5 }), rimStones))
  const soil = new THREE.Mesh(new THREE.CircleGeometry(20, 48), rockMat)
  soil.rotation.x = -Math.PI / 2
  soil.position.y = -0.78
  shrine.add(soil)

  // 能量：沿著刻痕流動的光、溢出的光暈，啟動時由中心往外點亮
  const haloCanvas = document.createElement('canvas')
  haloCanvas.width = haloCanvas.height = 256
  const hx = haloCanvas.getContext('2d')
  hx.filter = 'blur(7px)'
  hx.drawImage(carve, 0, 0, 256, 256)
  const powerU = {
    t: { value: 0 }, arc: { value: 0 },
    lineMap: { value: new THREE.CanvasTexture(carve) },
    haloMap: { value: new THREE.CanvasTexture(haloCanvas) }
  }
  const NOISE = `
    float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    float fbm(vec2 p) { return n(p) * 0.55 + n(p * 2.1 + 7.0) * 0.3 + n(p * 4.3 + 3.0) * 0.15; }`
  const glowShader = (vertexExtra, fragmentShader) => new THREE.ShaderMaterial({
    uniforms: powerU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv; varying vec3 vP; varying float vFacing;
      void main() { vUv = uv; vP = position; vFacing = 1.0; ${vertexExtra}
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float t; uniform float arc; uniform sampler2D lineMap; uniform sampler2D haloMap;
      varying vec2 vUv; varying vec3 vP; varying float vFacing; ${NOISE} ${fragmentShader}`
  })
  const flowMat = glowShader('', `
    void main() {
      vec2 p = vUv - 0.5; float r = length(p) * 2.0;
      float lit = smoothstep(r * 0.95, r * 0.95 + 0.35, arc * 1.35);
      float flow = fbm(p * 13.0 - vec2(t * 0.25, t * 0.4));
      float pulse = pow(max(0.0, sin(r * 9.0 - t * 1.6)), 10.0);
      float l = texture2D(lineMap, vUv).r, g = texture2D(haloMap, vUv).r;
      vec3 c = vec3(0.35, 0.75, 1.0) * l * (0.1 + 1.1 * flow * flow + 0.5 * pulse)
             + vec3(0.06, 0.28, 0.75) * g * (0.35 + 0.9 * flow + 0.6 * pulse);
      gl_FragColor = vec4(c * lit * smoothstep(1.0, 0.9, r), 1.0);
    }`)
  const flow = new THREE.Mesh(new THREE.PlaneGeometry(DAIS_R * 2, DAIS_R * 2), flowMat)
  flow.rotation.x = -Math.PI / 2
  flow.position.y = 0.02
  shrine.add(flow)
  // 從刻痕升起的光幕：越高越淡，帶著細絲
  const veilMat = glowShader('vFacing = abs(normalize(normalMatrix * normal).z);', `
    void main() {
      float a = vUv.x * 60.0;
      float s = pow(fbm(vec2(a, vUv.y * 1.4 - t * 0.22)), 3.0) * 2.6;
      float f = pow(1.0 - vUv.y, 2.6) * smoothstep(0.0, 0.5, vFacing);
      gl_FragColor = vec4(vec3(0.12, 0.42, 0.95) * s * f * arc * 0.8, 1.0);
    }`)
  for (const [R, H] of [[DAIS_R * 0.9, 1.9], [DAIS_R * 0.39, 3.2]]) {
    const veil = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 64, 1, true), veilMat)
    veil.position.y = H / 2
    shrine.add(veil)
  }

  sliceStart = 0
  await breathe()
  // 石英：不規則六角柱，一端收成偏心的尖頂，每顆都不一樣
  function quartz(r, h, both = false) {
    const N = 6
    const ang = Array.from({ length: N }, (_, i) => ((i + rnd(0.42)) / N) * Math.PI * 2)
    const rad = ang.map(() => r * (0.82 + Math.random() * 0.36))
    const taper = 0.8 + Math.random() * 0.12
    const ringAt = (y, k, jag) => ang.map((a, i) => [Math.cos(a) * rad[i] * k, y + rnd(jag), Math.sin(a) * rad[i] * k])
    const low = ringAt(both ? h * 0.24 : 0, 1, both ? h * 0.12 : 0)
    const high = ringAt(h * (0.7 + Math.random() * 0.08), taper, h * 0.14)
    const apex = [rnd(r * 0.7), h, rnd(r * 0.7)]
    const base = [rnd(r * 0.5), 0, rnd(r * 0.5)]
    const pos = [], uv = []
    const tri = (...ps) => ps.forEach((q, i) => { pos.push(...q); uv.push(i * 0.35 + q[0], q[1] / h) })
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N
      tri(low[i], high[i], high[j]); tri(low[i], high[j], low[j]); tri(high[i], apex, high[j])
      if (both) tri(base, low[i], low[j])
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    g.computeVertexNormals() // 沒有共用頂點，自然是銳利的晶面
    return g
  }
  // 內部的雲霧與裂面；底部吸收石台的光所以較亮
  const inner = await pixelTexture(128, 256, (u, v) => {
    const veins = Math.pow(clamp(1 - Math.abs(n2(u * 1.5, v * 0.8) - 0.5) * 16), 2)
    const k = clamp(Math.pow(1 - v, 1.7) * 0.85 + 0.08 + veins * 0.4 * (1 - v * 0.6) + 0.12 * n2(u, v))
    return [70 * k, 165 * k, 255 * k]
  }, { color: true })
  const quartzMat = new THREE.MeshPhysicalMaterial({
    color: small ? 0x4b93dc : 0xe4f2ff, metalness: 0, roughness: 0.07, ior: 1.54, envMapIntensity: 1.5,
    emissive: 0xffffff, emissiveMap: inner, emissiveIntensity: 0,
    // 桌機用真折射；手機改半透明，省一次全畫面重繪
    ...(small ? { transparent: true, opacity: 0.72 } : { transmission: 0.94, thickness: 0.7, attenuationColor: new THREE.Color(0x6db8ff), attenuationDistance: 1.3, dispersion: 1.2 })
  })
  const crystals = new THREE.Group()
  shrine.add(crystals)
  // 晶簇長在石台邊緣，正前方留空才不會擋住劍
  for (const [deg, size] of [[28, 0.75], [152, 0.7], [200, 1.15], [236, 0.85], [282, 1.1], [322, 1.3], [352, 0.8]]) {
    const a = (deg / 180) * Math.PI
    const cluster = new THREE.Group()
    cluster.position.set(Math.cos(a) * (DAIS_R - 0.05), -0.06, Math.sin(a) * (DAIS_R - 0.05))
    const n = small ? 5 : 8
    for (let i = 0; i < n; i++) {
      const lead = i === 0
      const h = size * (lead ? 1.75 : 0.45 + Math.random() * 0.8)
      const m = new THREE.Mesh(quartz(size * (lead ? 0.2 : 0.08 + Math.random() * 0.08), h), quartzMat)
      const b = Math.random() * Math.PI * 2, d = lead ? 0 : size * (0.14 + Math.random() * 0.3)
      m.position.set(Math.cos(b) * d, 0, Math.sin(b) * d)
      m.rotation.set(Math.sin(b) * (lead ? 0.1 : 0.3 + Math.random() * 0.35), Math.random() * 6, -Math.cos(b) * (lead ? 0.1 : 0.3 + Math.random() * 0.35))
      cluster.add(m)
    }
    crystals.add(cluster)
  }
  // 幾片斷晶被魔力托起，緩緩漂浮
  const shards = Array.from({ length: small ? 4 : 7 }, (_, i) => {
    const m = new THREE.Mesh(quartz(0.07 + Math.random() * 0.04, 0.34 + Math.random() * 0.24, true), quartzMat)
    m.userData = { a: (i / 7) * Math.PI * 2 + 0.4, r: 1.7 + (i % 3) * 0.55, y: 0.7 + (i % 4) * 0.6, s: 0.25 + (i % 5) * 0.07, tilt: rnd(1.2) }
    crystals.add(m)
    return m
  })

  // 立石：環繞石台的古老石柱，正面刻著發光的盧恩符文
  const pillarRune = canvasTexture(128, 512, (ctx, w, h) => {
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 7
    ctx.lineCap = 'round'
    ctx.shadowColor = '#fff'
    ctx.shadowBlur = 12
    for (let i = 0; i < 5; i++) strokeRune(ctx, i * 3 + 1, w / 2, 56 + i * 100, 46, 66)
  })
  const pillarRuneMat = glowMat(pillarRune)
  for (const [deg, H] of [[192, 3.6], [222, 4.6], [250, 3.9], [276, 5], [302, 4.2], [330, 4.9], [354, 3.4]]) {
    const a = (deg / 180) * Math.PI
    const g = new THREE.BoxGeometry(1.15, H, 0.7, 12, 36, 8)
    const P = g.attributes.position
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i)
      const k = 1 - 0.16 * (y / H + 0.5) // 往上略收
      // 大起伏加上邊角剝落
      const edge = Math.max(Math.abs(x) / 0.575 + Math.abs(z) / 0.35 - 1.25, 0) + Math.max(Math.abs(y) / (H / 2) - 0.93, 0) * 3
      const d = (n2(y * 0.09 + deg * 0.013, x * 0.12 + z * 0.1) - 0.5) * 0.34
      const chip = 1 - edge * (0.12 + 0.55 * Math.max(0, n2(y * 0.23 + deg * 0.07, x * 0.3 + z * 0.4) - 0.42))
      P.setXYZ(i, x * k * chip + d, y + (y > H * 0.3 ? x * 0.22 + d : 0), z * k * chip + d * 0.5)
    }
    g.computeVertexNormals()
    const pillar = new THREE.Group()
    pillar.add(new THREE.Mesh(g, rockMat))
    const rune = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 2.2), pillarRuneMat)
    rune.position.set(0, 0, 0.47)
    pillar.add(rune)
    const R = 7
    pillar.position.set(Math.cos(a) * R, H / 2 - 0.95, Math.sin(a) * R)
    pillar.lookAt(shrine.position.x, pillar.position.y + DAIS_Y, shrine.position.z)
    pillar.rotateZ(rnd(0.1))
    shrine.add(pillar)
  }

  sliceStart = 0
  await breathe()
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
  function burst(x, y, z, n, power, cool) {
    for (let i = 0; i < n; i++) {
      const s = sp[next++ % NS]
      const a = Math.random() * Math.PI * 2
      const v = (1.5 + Math.random() * 4.5) * power
      s.x = x; s.y = y; s.z = z; s.cool = cool
      s.vx = Math.cos(a) * v; s.vz = Math.sin(a) * v; s.vy = (1 + Math.random() * 4.2) * power
      s.life = s.max = 0.45 + Math.random() * 0.75
    }
  }
  function strike(y) {
    burst(HIT_X, y, 0, small ? 45 : 90, 1, false)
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

  const cSteel = new THREE.Color(0xffffff), cHot = new THREE.Color(0x2a1a14)
  const colFire = new THREE.Color(0x140d08), colArc = new THREE.Color(0x090d1f)
  const cFire = new THREE.Color(0xff8a30), cArc = new THREE.Color(0x6cc0ff), cTmp = new THREE.Color()
  const Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1)
  const q = () => new THREE.Quaternion()
  const qLie = q().setFromAxisAngle(Z, -Math.PI / 2).multiply(q().setFromAxisAngle(Y, Math.PI / 2))
  const qDown = q(), qSpin = q()
  const look = new THREE.Vector3()
  let t = 0, flash = 0, cycle = 0, ring = 0
  const seated = [false, false, false]
  // 捲動進度換算成運鏡進度：前段留給打劍身，後段留給拼裝
  const PACE = [[0, 0], [0.24, 0.17], [0.32, 0.26], [0.45, 0.42], [0.6, 0.66], [0.71, 0.88], [1, 1]]
  const pace = (v) => {
    const i = Math.max(1, PACE.findIndex(([a]) => v <= a))
    const [a0, b0] = PACE[i - 1], [a1, b1] = PACE[i]
    return lerp(b0, b1, clamp((v - a0) / (a1 - a0)))
  }
  const PERIOD = 1.7

  function draw(dt) {
    t += dt
    p += (goal - p) * (1 - Math.exp(-dt * 6))
    if (Math.abs(goal - p) < 0.0002) p = goal
    mouse.cx += (mouse.x - mouse.cx) * 0.06
    mouse.cy += (mouse.y - mouse.cy) * 0.06

    const c = pace(p)
    const mix = track(c, [[0.5, 0], [0.74, 1]])
    // 魔法陣先微亮，等劍拼好才全開
    const arc = track(p, [[0.5, 0], [0.7, 0.42], [0.87, 0.46], [0.93, 1]])
    // 鐵條 → 劍身：跟著捲動一段一段被打長、打薄
    const shape = track(p, [[0.03, 0], [0.23, 1]])
    const lift = track(c, [[0.17, 0], [0.36, 1]])
    const flip = track(c, [[0.52, 0], [0.76, 1]])

    // 鏡頭：文字在左時把主體推到右邊；手機則把主體往上推
    const side = portrait ? 0 : track(c, [[0, -2.3], [0.32, 0], [0.7, 0], [0.88, -2.3]])
    const drop = portrait ? track(c, [[0, -1.7], [0.32, -0.6], [0.7, -0.8], [0.88, -1.6]]) : 0
    const z = track(c, [[0, portrait ? 14.5 : 9.8], [0.26, portrait ? 11 : 7.4], [0.42, -0.5], [0.66, -21.5], [0.88, portrait ? END_Z + 14 : END_Z + 10.8], [1, portrait ? END_Z + 13.6 : END_Z + 10.4]])
    const y = track(c, [[0, 3], [0.26, 2.3], [0.4, MOUTH_Y], [0.68, MOUTH_Y], [0.88, 1.7]])
    camera.position.set(side + mouse.cx * 0.45, y + drop - mouse.cy * 0.3, z)
    look.set(side, track(c, [[0, 0.7], [0.26, 0.9], [0.4, MOUTH_Y], [0.68, MOUTH_Y], [0.88, 0.62]]) + drop, z - 9)
    camera.lookAt(look)

    scene.background.lerpColors(colFire, colArc, mix)
    scene.fog.color.copy(scene.background)
    scene.fog.near = 12
    scene.fog.far = 30
    rim.color.lerpColors(cFire, cArc, mix)

    // 打鐵
    const workOn = c < 0.52
    workshop.visible = hammer.visible = furnace.visible = workOn
    hearth.visible = c < 0.84
    key.castShadow = workOn
    const away = track(c, [[0.17, 0], [0.28, 1]])
    const before = cycle
    cycle = (t % PERIOD) / PERIOD
    let swing
    if (cycle < 0.55) swing = smooth(cycle / 0.55)
    else if (cycle < 0.7) swing = 1
    else if (cycle < 0.8) swing = 1 - Math.pow((cycle - 0.7) / 0.1, 2)
    else swing = Math.sin(((cycle - 0.8) / 0.2) * Math.PI) * 0.1
    if (before < 0.8 && before >= 0.5 && cycle >= 0.8 && away < 0.05) strike(lerp(0.3, 0.12, shape))
    const lay = lerp(0.14, 0.055, shape) // 鐵條比劍身厚，墊高一點才會貼著砧面
    hammer.position.set(HIT_X + Math.sin(SWING_Y) * GRIP + away * 2.5, HEAD_FACE + 0.03 + lay + lerp(0.14, 0.03, shape) + away * 3.5, Math.cos(SWING_Y) * GRIP)
    hammer.rotation.set(swing * 0.85, SWING_Y, 0)
    blade.morphTargetInfluences[0] = 1 - shape
    tang.position.y = lerp(BAR[0] + 0.1, 0.02, shape)
    tang.scale.set(1, lerp(0.12, 1, shape), 1)
    tongs.visible = workOn && away < 0.99
    tongs.position.set(lerp(-1.75 + BAR[0], -2.75, shape) - away * 3.5, lay + away * 1.2, 0)
    const puff = 0.5 + 0.5 * Math.sin(t * 1.5)
    folds.forEach((f, i) => {
      f.rotation.z = lerp(-0.16, 0.1 + puff * 0.22, i / 8)
      f.position.y = lerp(-0.1, 0.06, i / 8)
    })
    flash *= Math.exp(-dt * 7)
    flare.material.opacity = flash * 0.9
    flare.scale.setScalar(1.2 + flash * 2.6)
    const flick = 0.86 + 0.09 * Math.sin(t * 11) + 0.05 * Math.sin(t * 23.7)
    flameU.t.value = t
    flameU.power.value = 1 + flash * 0.25
    coalMat.emissiveIntensity = 1.5 * flick
    blaze.intensity = (workOn ? 60 : 0) * flick

    // 劍：躺在鐵砧 → 浮起、飛過隧道 → 劍尖朝下懸在魔法陣上
    const heat = track(c, [[0.24, 1], [0.34, 0.55], [0.5, 1], [0.6, 0.9], [0.74, 0]])
    bladeMat.color.lerpColors(cSteel, cHot, heat)
    bladeMat.emissiveIntensity = heat * (1.05 + Math.sin(t * 5) * 0.07 + flash * 0.7)
    const sz = track(c, [[0.2, 0], [0.3, -0.8], [0.42, -7.4], [0.66, -28.4], [0.78, END_Z]])
    const fly = lift * (1 - flip)
    const tilt = (portrait ? 1.05 : 0.12) * fly
    sword.scale.setScalar(1 - 0.16 * fly)
    const bob = Math.sin(t * 1.1) * 0.08
    sword.position.set(lerp(-1.75, lerp(-Math.cos(tilt), 0, flip), lift), lerp(lay, lerp(MOUTH_Y - Math.sin(tilt), 1.75, flip) + bob, lift), sz)
    qSpin.setFromAxisAngle(Y, Math.sin(t * 0.45) * 0.55)
    qDown.setFromAxisAngle(Z, -Math.PI)
    sword.quaternion.copy(qLie)
    if (lift > 0) {
      const qFly = q().setFromAxisAngle(Z, -Math.PI / 2 + tilt).multiply(q().setFromAxisAngle(Y, Math.PI / 2 + c * 9 * lift))
      sword.quaternion.copy(qFly.slerp(qDown.multiply(qSpin), flip))
    }
    // 拼裝：護手、握柄、劍首依序沿著柄舌套上去，到位時迸出一圈光
    parts.forEach((part, i) => {
      const k = track(p, [[0.71 + i * 0.05, 0], [0.76 + i * 0.05, 1]])
      const off = 1 - k
      part.visible = k > 0.002
      part.position.set(Math.sin(off * 2.2) * 0.5 * (i % 2 ? -1 : 1), -off * 3.6, 0)
      part.rotation.y = off * off * 5
      const on = k > 0.985
      if (on && !seated[i] && goal > p - 0.02) {
        ring = 1
        burst(sword.position.x, sword.position.y + [0.05, 0.6, 1.25][i], END_Z, small ? 22 : 44, 0.55, true)
      }
      seated[i] = on
    })
    ring *= Math.exp(-dt * 4)
    tangMat.color.copy(bladeMat.color)
    tangMat.emissiveIntensity = heat
    scene.environmentIntensity = lerp(0.55, 0.8, arc)
    fire.position.set(0.3, lerp(0.7, 2, lift), sz + 0.9)
    fire.intensity = heat * (6 + 16 * lift + Math.sin(t * 9) * 1.5 + flash * 40)
    arcane.position.set(0, -1.1, END_Z + 0.9)
    arcane.intensity = arc * (26 + Math.sin(t * 2) * 4) + ring * 45
    const etched = track(p, [[0.87, 0], [0.93, 1]])
    runeMat.opacity = etched * (0.88 + Math.sin(t * 2.4) * 0.12)
    // 刻了符文的劍身略暗，光紋才跳得出來
    bladeMat.color.multiplyScalar(1 - 0.35 * etched)
    mat.gem.emissiveIntensity = etched * 2.4

    shrine.visible = c > 0.5
    powerU.t.value = t
    powerU.arc.value = arc
    slabMat.emissiveIntensity = arc * (0.55 + Math.sin(t * 1.3) * 0.1)
    quartzMat.emissiveIntensity = arc * (1.15 + Math.sin(t * 1.7) * 0.15)
    pillarRuneMat.opacity = clamp(arc * 1.4 - 0.5) * (0.75 + Math.sin(t * 0.9) * 0.12)
    key.intensity = lerp(1.3, 0.55, mix)
    for (const m of shards) {
      const u = m.userData
      const a = u.a + t * 0.07
      m.position.set(Math.cos(a) * u.r, u.y * arc + Math.sin(t * u.s * 2 + u.a) * 0.12, Math.sin(a) * u.r)
      m.rotation.set(u.tilt + Math.sin(t * u.s) * 0.2, t * u.s, u.tilt * 0.6)
    }

    // 粒子
    const sPos = sparks.geometry.attributes.position, sCol = sparks.geometry.attributes.color
    sp.forEach((s, i) => {
      if (s.life <= 0) return
      s.life -= dt
      s.vy -= 9.8 * dt
      s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt
      const k = clamp(s.life / s.max)
      sPos.setXYZ(i, s.x, s.life > 0 ? s.y : -999, s.z)
      if (s.cool) sCol.setXYZ(i, k * k * 0.6, k * 1.1, k * 1.6)
      else sCol.setXYZ(i, k * 1.6, k * k * 1.1, k * k * k * 0.7)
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
  let trial = 0, crawl = 0 // 開場試跑：前 12 格有 8 格低於每秒 8 格，就通知外面改用靜態開場
  function frame(now) {
    raf = 0
    if (dead || !visible || document.hidden) return
    const raw = (now - last) / 1000
    last = now
    draw(Math.min(raw, 0.05))
    if (onTooSlow && trial < 12) {
      trial++
      if (raw > 0.125 && ++crawl === 8) onTooSlow()
      if (dead) return // 外面決定換成靜態開場；已經捲進動畫時不換，繼續播
    }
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
      if (o.isInstancedMesh) o.dispose()
      // 有些零件一個面用一種材質，material 會是陣列
      for (const m of [].concat(o.material || [])) {
        for (const u of Object.values(m.uniforms || {})) if (u.value && u.value.isTexture) u.value.dispose()
        for (const k of ['map', 'emissiveMap', 'roughnessMap', 'bumpMap']) if (m[k]) m[k].dispose()
        m.dispose()
      }
    })
    if (scene.environment) scene.environment.dispose()
    pmrem.dispose()
    renderer.dispose()
  }
}
