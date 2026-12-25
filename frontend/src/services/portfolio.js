// 冒險相簿／作品頁共用：把資料庫的 works 列轉成原版畫面用的欄位，並整理分類圖卡。
import { mediaUrl, youtubeEmbedUrl, LICENSE_LABELS } from './content'
import sizes from 'virtual:media-sizes'
import allCategoryImg from '../assets/categories/all.webp'

// 原版（職訓版）的分類與分類圖。後台「相簿分類」沒設定或資料表還沒建立時用這份。
// 圖片路徑是 Storage 裡已上架作品的圖；「全部」沒填圖時用內建的站主插圖。
export const DEFAULT_CATEGORIES = [
  { name: '全部', image_path: null },
  { name: '場景插畫', image_path: 'seed/works/sceneB.webp' },
  { name: '人物插畫', image_path: 'seed/works/character_ligh.webp' },
  { name: '手繪', image_path: 'seed/works/hand.webp' },
  { name: '隨筆/塗鴉/梗圖', image_path: 'seed/works/sketch.webp' }
]

const GRADIENTS = [
  'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
  'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
  'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
  'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
  'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)',
  'linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)',
  'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)'
]

// 同一個字串永遠得到同一個漸層（原版是隨機，這裡固定下來避免每次重繪都變色）
export function gradientFor(text) {
  let h = 0
  for (const ch of String(text || '')) h = (h * 31 + ch.codePointAt(0)) >>> 0
  return GRADIENTS[h % GRADIENTS.length]
}

export function formatWorkDate(work) {
  if (work.completed_on) {
    const d = new Date(`${String(work.completed_on).slice(0, 10)}T00:00:00`)
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleDateString('zh-TW', { year: 'numeric', month: 'long', day: 'numeric' })
    }
  }
  return work.year ? `${work.year} 年` : ''
}

export function toPortfolioWork(row) {
  const gallery = (Array.isArray(row.gallery) ? row.gallery : [])
    .map((g) =>
      g && g.type === 'youtube'
        ? { type: 'youtube', title: g.title || '', embed: youtubeEmbedUrl(g.url) }
        : { type: 'image', title: (g && g.title) || '', url: mediaUrl(g && g.url), thumb: mediaUrl(g && g.url, 640), preview: mediaUrl(g && g.url, 1400) }
    )
    .filter((g) => g.embed || g.url)
  return {
    id: row.id,
    title: row.title,
    category: row.category || '',
    description: row.description || '',
    image: mediaUrl(row.image_path),
    thumb: mediaUrl(row.image_path, 640),
    preview: mediaUrl(row.image_path, 1400),
    size: sizes[row.image_path] || [],
    gallery,
    tags: row.tags || [],
    dimensions: row.dimensions || '',
    software: row.medium || '',
    duration: row.duration || '',
    process: row.process || '',
    date: formatWorkDate(row),
    license: LICENSE_LABELS[row.license_status] || '',
    featured: Boolean(row.is_featured)
  }
}

// 放大檢視用：同一張圖的小圖（kind 是 thumb 或 preview）
export function smallOf(work, url, kind) {
  const hit = work && [{ url: work.image, thumb: work.thumb, preview: work.preview }, ...(work.gallery || [])].find((g) => g.url === url)
  return (hit && hit[kind]) || url
}

// rows：後台「相簿分類」的資料（null = 讀不到，用預設）。作品裡出現、但分類表沒有的分類補在最後。
export function buildCategories(rows, works = []) {
  const source = Array.isArray(rows) && rows.length ? rows : DEFAULT_CATEGORIES
  const list = source.map((r) => ({
    name: r.name,
    image: mediaUrl(r.image_path, 640) || (r.name === '全部' ? allCategoryImg : null),
    fallback: r.name === '全部' ? allCategoryImg : null
  }))
  if (!list.some((c) => c.name === '全部')) list.unshift({ name: '全部', image: allCategoryImg, fallback: allCategoryImg })
  for (const w of works) {
    if (w.category && !list.some((c) => c.name === w.category)) {
      const cover = works.find((x) => x.category === w.category && x.image)
      list.push({ name: w.category, image: cover ? cover.thumb || cover.image : null, fallback: null })
    }
  }
  return list
}
