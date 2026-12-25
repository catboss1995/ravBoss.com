<template>
  <canvas ref="canvas" class="ember-field" aria-hidden="true"></canvas>
</template>

<script>
// 爐火餘燼：從底部往上飄的火星。離開畫面或切到別的分頁時自動暫停。
import { motionAllowed } from '../motion/env'

// 盧恩符文的筆畫（單位方格），每筆是一串折線
const RUNES = [
  [[0, 1, 0, 0, 0.6, 0.3], [0, 0.35, 0.6, 0.65]],
  [[0, 1, 0, 0, 0.6, 0.25, 0, 0.5, 0.6, 1]],
  [[0.6, 0, 0, 0.5, 0.6, 1]],
  [[0.3, 1, 0.3, 0], [0, 0.35, 0.3, 0, 0.6, 0.35]],
  [[0, 1, 0.6, 0.4, 0.3, 0, 0, 0.4, 0.6, 1]],
  [[0, 1, 0, 0, 0.6, 1, 0.6, 0]]
]

export default {
  name: 'EmberField',
  props: { count: { type: Number, default: 46 }, runes: Boolean },
  mounted() {
    // 等第一個畫面畫完再量尺寸、開始動
    this.wait = setTimeout(() => this.start(), 300)
  },
  beforeUnmount() {
    clearTimeout(this.wait)
    if (this.stop) this.stop()
  },
  methods: {
  start() {
    if (!motionAllowed() || !('IntersectionObserver' in window)) return
    const canvas = this.$refs.canvas
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    let w = 0
    let h = 0
    let raf = 0
    let last = 0
    let visible = false
    const n = window.innerWidth <= 768 ? Math.round(this.count * 0.5) : this.count
    const spawn = (e, anywhere) => {
      e.x = Math.random() * w
      e.y = anywhere ? Math.random() * h : h + 8
      e.v = 14 + Math.random() * 38
      e.r = 0.7 + Math.random() * 1.9
      e.p = Math.random() * 6.28
      e.hue = 18 + Math.random() * 24
      e.rune = this.runes && Math.random() < 0.4 ? RUNES[(Math.random() * RUNES.length) | 0] : null
      return e
    }
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      w = canvas.clientWidth
      h = canvas.clientHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    const embers = Array.from({ length: n }, () => spawn({}, true))
    const frame = (now) => {
      if (!visible || document.hidden) {
        raf = 0
        return
      }
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      ctx.clearRect(0, 0, w, h)
      ctx.globalCompositeOperation = 'lighter'
      for (const e of embers) {
        e.y -= e.v * dt
        e.p += dt * 1.6
        const x = e.x + Math.sin(e.p) * 12
        if (e.y < -10) spawn(e)
        const a = Math.max(0, Math.min(1, e.y / h)) * (0.55 + 0.45 * Math.sin(e.p * 3))
        if (e.rune) {
          const s = 9 + e.r * 5
          ctx.lineWidth = 1.6
          ctx.strokeStyle = `hsla(${e.hue + 8}, 100%, 62%, ${a * 0.75})`
          ctx.beginPath()
          for (const l of e.rune) for (let i = 0; i < l.length; i += 2) ctx[i ? 'lineTo' : 'moveTo'](x + l[i] * s, e.y + l[i + 1] * s)
          ctx.stroke()
          continue
        }
        ctx.fillStyle = `hsla(${e.hue}, 100%, 55%, ${a * 0.18})`
        ctx.beginPath()
        ctx.arc(x, e.y, e.r * 3.6, 0, 6.29)
        ctx.fill()
        ctx.fillStyle = `hsla(${e.hue + 14}, 100%, 70%, ${a})`
        ctx.beginPath()
        ctx.arc(x, e.y, e.r, 0, 6.29)
        ctx.fill()
      }
      raf = requestAnimationFrame(frame)
    }
    const kick = () => {
      if (raf || !visible || document.hidden) return
      last = performance.now()
      raf = requestAnimationFrame(frame)
    }
    const io = new IntersectionObserver(([en]) => {
      visible = en.isIntersecting
      kick()
    })
    io.observe(canvas)
    window.addEventListener('resize', resize)
    document.addEventListener('visibilitychange', kick)
    this.stop = () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      window.removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', kick)
    }
  }
  }
}
</script>

<style scoped>
.ember-field {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
</style>
