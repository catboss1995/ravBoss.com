// 各頁的標題與描述。瀏覽時由 router 使用，建置時由 scripts/spa-fallback.mjs 寫進每個路由的 HTML，
// 所以這個檔案不能 import 任何只有瀏覽器或 Vite 才有的東西。
export const SITE_URL = 'https://catboss1995.github.io/ravBoss.com/'
export const SITE_NAME = 'RavBoss'

const HOME = {
  title: '',
  description: '貓大（烏鴉）的奇幻插畫作品站：角色設定、場景插畫與手繪作品，並接受頭像、半身、全身與場景繪圖委託。'
}

export const PAGE_META = {
  home: HOME,
  about: { title: '關於貓大', description: '認識貓大（烏鴉）：奇幻插畫、角色設定、世界觀設計與概念藝術，以及各社群連結。' },
  portfolio: { title: '冒險相簿 Portfolio', description: '貓大的奇幻插畫作品集：場景插畫、人物插畫、手繪與隨筆塗鴉，附草稿、上色過程與創作說明。' },
  commission: { title: '委託鐵匠鋪 Commission', description: '貓大的繪圖委託：頭像、半身、全身角色與精細插畫的參考價目、委託流程與使用授權說明。' },
  board: { title: '告示板 Board', description: 'RavBoss 的最新公告與活動消息。' },
  store: { title: '公會市集 Goods', description: '貓大自製的免費工具：靈光閣 Lumina Craft 繪師委託工作室、瀏覽器翻譯與擋廣告擴充，以及 RavBoss 的周邊商品。' },
  links: { title: '冒險者 Friends Links', description: '一起冒險的創作夥伴與推薦連結。' },
  terms: { title: '委託契約 Terms', description: '貓大繪圖委託契約：委託流程、付款條件、修改次數、著作權與使用授權、取消與交付規定。' },
  news: { title: '冒險日誌 Blog', description: '貓大的創作紀錄與冒險故事。' },
  'not-found': { title: '頁面未找到', description: HOME.description }
}

export function metaFor(name) {
  return PAGE_META[name] || HOME
}

export function fullTitle(title) {
  return title ? `${title}｜${SITE_NAME}` : `${SITE_NAME}｜貓大的奇幻插畫與委託`
}

// 站內換頁時同步更新標題、描述、標準網址與分享資訊；path 是網站根目錄之後的路徑
export function setPageMeta({ title, description }, path) {
  const text = description || HOME.description
  const set = (selector, attr, value) => {
    const el = document.querySelector(selector)
    if (el) el.setAttribute(attr, value)
  }
  document.title = fullTitle(title)
  set('meta[name="description"]', 'content', text)
  set('meta[property="og:title"]', 'content', fullTitle(title))
  set('meta[property="og:description"]', 'content', text)
  if (path === undefined) return
  const url = SITE_URL + path.replace(/^\/+|\/+$/g, '').replace(/.$/, '$&/')
  set('link[rel="canonical"]', 'href', url)
  set('meta[property="og:url"]', 'content', url)
}
