// v-foil：滑鼠移過卡片時傾斜，燙金的反光跟著游標走（樣式在 styles/ornament.scss 的 .foil）
import { motionAllowed } from './env'

export default {
  mounted(el) {
    if (!motionAllowed() || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    el.classList.add('foil')
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect()
      const x = (e.clientX - r.left) / r.width
      const y = (e.clientY - r.top) / r.height
      el.style.setProperty('--mx', `${x * 100}%`)
      el.style.setProperty('--my', `${y * 100}%`)
      el.style.setProperty('--ry', `${(x - 0.5) * 12}deg`)
      el.style.setProperty('--rx', `${(0.5 - y) * 10}deg`)
    })
    el.addEventListener('pointerleave', () => {
      el.style.setProperty('--rx', '0deg')
      el.style.setProperty('--ry', '0deg')
    })
  }
}
