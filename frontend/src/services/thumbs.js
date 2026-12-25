// 小圖：列表用 640、內頁用 1400，點開放大才載原圖。
// 1. 既有的圖：縮圖放在 public/thumbs，清單在 thumbs.json
// 2. 後台新上傳的圖：檔名以 _s 結尾，旁邊就有同名的 .640.webp 與 .1400.webp（見 admin.js 的 uploadImage）
import ready from './thumbs.json'

export const THUMB_WIDTHS = [640, 1400]

export function variantPaths(path) {
  const m = /^(.*\/\d+-[a-z0-9]+_s)\.\w+$/.exec(path || '')
  return m ? THUMB_WIDTHS.map((w) => `${m[1]}.${w}.webp`) : []
}

// 回傳 { local } 網站內的縮圖、{ stored } Storage 裡的縮圖，或 null（沒有合適的，就用原圖）
export function smallVersion(path, width) {
  const size = THUMB_WIDTHS.find((w) => w >= width)
  if (!size) return null
  if (ready[path] && ready[path].includes(size)) {
    return { local: `thumbs/${path.replace(/\//g, '__').replace(/\.\w+$/, '')}-${size}.webp` }
  }
  const stored = variantPaths(path)[THUMB_WIDTHS.indexOf(size)]
  return stored ? { stored } : null
}
