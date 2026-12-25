// v-halftone：圖片捲進畫面時，從網點長成完整的圖。不支援或減少動態時就是一般圖片
import { motionAllowed } from './env'

export default {
  mounted(el) {
    if (!motionAllowed() || !('IntersectionObserver' in window)) return
    el.classList.add('dots-wait')
    const show = () => {
      el.classList.remove('dots-wait')
      el.classList.add('dots-in')
    }
    el._dots = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      el._dots.disconnect()
      if (el.complete) return show()
      el.addEventListener('load', show, { once: true })
      el.addEventListener('error', show, { once: true })
    })
    el._dots.observe(el)
  },
  unmounted(el) {
    if (el._dots) el._dots.disconnect()
  }
}
