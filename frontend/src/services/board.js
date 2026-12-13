// 告示板（首頁布告欄、布告總覽）共用的小工具
import { withDefaults } from './categories'

// 原版的篩選按鈕
const DEFAULT_FILTERS = ['作品', '活動', '系統', '招募']

export function boardFilters(announcements = []) {
  const cats = withDefaults(DEFAULT_FILTERS, announcements.map((a) => a.category))
  return [{ tag: 'all', label: '全部' }, ...cats.map((c) => ({ tag: c, label: c }))]
}

export function matchesBoardFilter(a, tag) {
  return tag === 'all' || a.category === tag || (a.tags || []).includes(tag)
}

// 「3 分鐘前／5 小時前／2 天前」，超過 30 天顯示日期
export function formatTimeAgo(value, now = Date.now()) {
  const t = new Date(value).getTime()
  if (Number.isNaN(t)) return ''
  const diff = Math.max(0, now - t)
  const minutes = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)
  if (minutes < 60) return `${minutes} 分鐘前`
  if (hours < 24) return `${hours} 小時前`
  if (days <= 30) return `${days} 天前`
  return new Date(t).toLocaleDateString('zh-TW', { year: 'numeric', month: 'long', day: 'numeric' })
}

// 原版每張布告有 -1～1 的隨機傾斜；這裡依 id 固定，重新整理時不會亂跳
export function rotationFor(id) {
  let h = 0
  for (const ch of String(id)) h = (h * 31 + ch.codePointAt(0)) >>> 0
  return (((h % 200) / 100) - 1).toFixed(2)
}
