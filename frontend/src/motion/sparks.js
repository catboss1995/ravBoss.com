// 全站敲擊火花：點連結或按鈕時，從點擊處噴出打鐵火花。
// 只有火花還在飛的時候才跑動畫迴圈，平常不耗效能。
import { motionAllowed } from './env'

const TARGETS = 'a, button, [role="button"], .flyer'

export function installSparks() {
  if (!motionAllowed()) return () => {}
  const canvas = document.createElement('canvas')
  canvas.className = 'spark-layer'
  canvas.setAttribute('aria-hidden', 'true')
  document.body.appendChild(canvas)
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    canvas.remove()
    return () => {}
  }

  let parts = []
  let raf = 0
  let last = 0

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = window.innerWidth * dpr
    canvas.height = window.innerHeight * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.04)
    last = now
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)
    ctx.lineCap = 'round'
    parts = parts.filter((s) => (s.life -= dt) > 0)
    for (const s of parts) {
      s.vy += 900 * dt
      s.vx *= 1 - 1.4 * dt
      s.x += s.vx * dt
      s.y += s.vy * dt
      const k = s.life / s.max
      // 剛噴出是白熱，慢慢降溫成暗紅
      ctx.strokeStyle = `hsla(${14 + 34 * k}, 100%, ${38 + 42 * k}%, ${Math.min(1, k * 1.8)})`
      ctx.lineWidth = s.size * (0.4 + k * 0.6)
      ctx.beginPath()
      ctx.moveTo(s.x, s.y)
      ctx.lineTo(s.x - s.vx * 0.022, s.y - s.vy * 0.022)
      ctx.stroke()
    }
    raf = parts.length ? requestAnimationFrame(frame) : 0
  }

  function burst(x, y) {
    for (let i = 0; i < 22; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6
      const v = 160 + Math.random() * 360
      const life = 0.3 + Math.random() * 0.45
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life, max: life, size: 1 + Math.random() * 1.8 })
    }
    if (!raf) {
      last = performance.now()
      raf = requestAnimationFrame(frame)
    }
  }

  function onDown(e) {
    if (e.button !== 0 || !(e.target instanceof Element)) return
    const el = e.target.closest(TARGETS)
    // 後台不放特效，避免干擾編輯
    if (!el || el.disabled || el.closest('.admin')) return
    burst(e.clientX, e.clientY)
  }

  resize()
  window.addEventListener('resize', resize)
  // 用 click 而不是 pointerdown，手機捲動時碰到連結才不會亂噴
  document.addEventListener('click', onDown, true)
  return () => {
    cancelAnimationFrame(raf)
    window.removeEventListener('resize', resize)
    document.removeEventListener('click', onDown, true)
    canvas.remove()
  }
}
