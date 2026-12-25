// v-reveal：捲到時浮現。只處理一開始就在畫面下方的元素，所以就算腳本失敗內容也不會消失。
import { motionAllowed } from './env'

let io = null
function observer() {
  if (!io) {
    io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue
          e.target.classList.add('is-revealed')
          io.unobserve(e.target)
        }
      },
      { rootMargin: '0px 0px -8% 0px' }
    )
  }
  return io
}

export default {
  mounted(el, { value }) {
    if (!motionAllowed() || !('IntersectionObserver' in window)) return
    // 放到下一次繪製前一起量，不在掛載途中強制排版
    el._reveal = requestAnimationFrame(() => {
      if (el.getBoundingClientRect().top < window.innerHeight) return
      el.classList.add('will-reveal')
      if (value) el.style.setProperty('--reveal-delay', `${value * 90}ms`)
      observer().observe(el)
    })
  },
  unmounted(el) {
    cancelAnimationFrame(el._reveal)
    if (io) io.unobserve(el)
  }
}
