<template>
  <canvas ref="canvas" class="ember-field" aria-hidden="true"></canvas>
</template>

<script>
// 爐火餘燼：從底部往上飄的火星。離開畫面或切到別的分頁時自動暫停。
import { motionAllowed } from '../motion/env'

export default {
  name: 'EmberField',
  props: { count: { type: Number, default: 46 } },
  mounted() {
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
  },
  beforeUnmount() {
    if (this.stop) this.stop()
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
