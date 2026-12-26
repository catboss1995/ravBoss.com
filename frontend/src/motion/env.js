// 動態共用的判斷：系統開了「減少動態」就全部停用；測試環境（jsdom）沒有 matchMedia，也視為停用。
export function motionAllowed() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

// 3D 動畫另外要求 WebGL2，並尊重省流量模式
export function canRun3d() {
  if (!motionAllowed() || !window.WebGL2RenderingContext || !('IntersectionObserver' in window)) return false
  if (navigator.connection && navigator.connection.saveData) return false
  // 不在這裡試開 WebGL（會拖慢第一個畫面）；真的開不起來時 ForgeJourney 會改成靜態版
  return true
}

// 有沒有真正的顯示卡加速。沒有的話瀏覽器會用 CPU 硬算 3D，每秒只剩幾格、整頁卡住
// （遠端桌面、關掉硬體加速的電腦，還有搜尋引擎的檢查工具都是這樣），這時改用靜態開場。
export function hasFastGpu() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true })
    if (!gl) return false
    // 有些瀏覽器用軟體繪圖時不會照實拒絕，再看一次繪圖裝置的名稱
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
    const lose = gl.getExtension('WEBGL_lose_context')
    if (lose) lose.loseContext()
    return !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(name)
  } catch {
    return false
  }
}
