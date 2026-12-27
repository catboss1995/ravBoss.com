// Google Analytics 4：只在正式網址統計，後台不統計。
// 站內換頁由 GA 的「加強型評估」自動記錄，這裡不用另外送 page_view。
export const GA_ID = 'G-SGB0LGJL73'
const HOST = 'ravboss.tw'

export function installAnalytics(router, win = window) {
  if (win.location.hostname !== HOST) return
  let started = false

  const load = () => {
    const s = win.document.createElement('script')
    s.async = true
    s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`
    win.document.head.appendChild(s)
  }

  router.afterEach((to) => {
    // GA 的官方開關：設成 true 就完全不送資料
    win[`ga-disable-${GA_ID}`] = Boolean(to.meta.admin)
    if (started || to.meta.admin) return
    started = true
    win.dataLayer = win.dataLayer || []
    // gtag.js 只認得 arguments 物件，不能改成一般陣列
    const gtag = function () { win.dataLayer.push(arguments) }
    gtag('js', new Date())
    gtag('config', GA_ID)
    // 頁面載入完才下載，不跟首屏搶頻寬
    const later = () => win.setTimeout(load, 1500)
    if (win.document.readyState === 'complete') later()
    else win.addEventListener('load', later, { once: true })
  })
}
