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
