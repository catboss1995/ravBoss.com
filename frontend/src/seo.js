// 各頁的標題與描述。瀏覽時由 router 使用，建置時由 scripts/spa-fallback.mjs 寫進每個路由的 HTML，
// 所以這個檔案不能 import 任何只有瀏覽器或 Vite 才有的東西。
export const SITE_URL = 'https://catboss1995.github.io/ravBoss.com/'
export const SITE_NAME = 'RavBoss'

const HOME = {
  title: '',
  description: '貓大（烏鴉）的個人作品網站：奇幻插畫、角色設定與場景作品，也接受繪圖委託。'
}

export const PAGE_META = {
  home: HOME,
  about: { title: '關於貓大', description: '認識貓大（烏鴉）：奇幻插畫、角色設定、世界觀設計與概念藝術，以及各社群連結。' },
  portfolio: { title: '冒險相簿 Portfolio', description: '貓大的作品集：場景插畫、人物插畫、手繪與隨筆塗鴉。' },
  commission: { title: '委託鐵匠鋪 Commission', description: '繪圖委託的類型、參考價目與委託表單。' },
  board: { title: '告示板 Board', description: 'RavBoss 的最新公告與活動消息。' },
  store: { title: '公會市集 Goods', description: 'RavBoss 的周邊與商品。' },
  links: { title: '冒險者 Friends Links', description: '一起冒險的創作夥伴與推薦連結。' },
  terms: { title: '委託契約 Terms', description: '繪圖委託的流程、付款、修改與授權條款。' },
  news: { title: '冒險日誌 Blog', description: '貓大的創作紀錄與冒險故事。' },
  'not-found': { title: '頁面未找到', description: HOME.description }
}

export function metaFor(name) {
  return PAGE_META[name] || HOME
}

export function fullTitle(title) {
  return title ? `${title}｜${SITE_NAME}` : `${SITE_NAME}｜貓大的奇幻插畫與委託`
}

export function setPageMeta({ title, description }) {
  document.title = fullTitle(title)
  const el = document.querySelector('meta[name="description"]')
  if (el) el.setAttribute('content', description || HOME.description)
}
