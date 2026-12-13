// 公開頁讀取內容。一律只讀「已上架」資料（就算管理員登入中也一樣），
// 回傳 { status, items }：status 是 ok／empty／unconfigured／error，頁面依此顯示空狀態。
// 連不上或沒資料時不會回退成任何寫死的假資料。
import { supabase, MEDIA_BUCKET } from '../lib/supabase'

export const LICENSE_LABELS = {
  original: '原創',
  commission_ok: '委託作品（已獲公開授權）',
  fanart: '二創／同人',
  pending: '授權確認中',
  private: '不公開'
}

export function mediaUrl(path) {
  if (!path) return null
  if (/^https?:\/\//i.test(path)) return path
  if (!supabase) return null
  return supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path).data.publicUrl
}

export function youtubeEmbedUrl(url) {
  if (!url) return null
  const m = String(url).match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/))([\w-]{11})/)
  return m ? `https://www.youtube-nocookie.com/embed/${m[1]}` : null
}

// 只允許 http(s) 外部連結，其他（javascript: 等）一律不輸出
export function safeUrl(url) {
  return typeof url === 'string' && /^https?:\/\//i.test(url.trim()) ? url.trim() : null
}

const DEFAULT_ORDER = [
  ['sort_order', true],
  ['id', true]
]

// supabase-js 連不上時會自動重試幾次（約 7 秒）；超過這個時間就當成連不上，顯示錯誤狀態
export const REQUEST_TIMEOUT_MS = 10000

function withTimeout(promise, ms = REQUEST_TIMEOUT_MS) {
  let timer
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('timeout')), ms)
  })
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer))
}

async function run(query) {
  try {
    const { data, error } = await withTimeout(Promise.resolve(query))
    if (error) return { status: 'error', items: [], error }
    const items = Array.isArray(data) ? data : data ? [data] : []
    return { status: items.length ? 'ok' : 'empty', items }
  } catch (error) {
    return { status: 'error', items: [], error }
  }
}

export async function listPublished(table, { order = DEFAULT_ORDER, limit, where } = {}) {
  if (!supabase) return { status: 'unconfigured', items: [] }
  let q = supabase.from(table).select('*').eq('is_published', true)
  if (where) q = where(q)
  for (const [col, ascending] of order) q = q.order(col, { ascending })
  if (limit) q = q.limit(limit)
  return run(q)
}

export const listWorks = (opts) => listPublished('works', opts)
export const listFeaturedWorks = (limit = 6) =>
  listPublished('works', { limit, where: (q) => q.eq('is_featured', true) })
export const listPosts = () =>
  listPublished('posts', {
    order: [
      ['sort_order', true],
      ['published_at', false]
    ]
  })
export const listProducts = () => listPublished('products')
export const listAnnouncements = (limit) =>
  listPublished('announcements', {
    limit,
    order: [
      ['is_important', false],
      ['sort_order', true],
      ['published_at', false]
    ]
  })
export const listPartners = () => listPublished('partners')
// 冒險相簿的分類圖卡；資料表還沒建立（還沒跑 20261214000000 migration）時回 error，頁面改用預設分類
export const listPortfolioCategories = () => listPublished('portfolio_categories')

export async function getWork(id) {
  if (!supabase) return { status: 'unconfigured', item: null }
  const r = await run(supabase.from('works').select('*').eq('id', id).eq('is_published', true).maybeSingle())
  return { status: r.status === 'empty' ? 'notfound' : r.status, item: r.items[0] || null, error: r.error }
}

export async function getCommission() {
  if (!supabase) return { status: 'unconfigured', settings: null, prices: [] }
  const [s, p] = await Promise.all([
    run(supabase.from('commission_settings').select('*').eq('id', 1).maybeSingle()),
    listPublished('commission_prices')
  ])
  if (s.status === 'error' || p.status === 'error') {
    return { status: 'error', settings: null, prices: [], error: s.error || p.error }
  }
  return { status: 'ok', settings: s.items[0] || null, prices: p.items }
}

export function formatDate(value) {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString('zh-TW', { year: 'numeric', month: 'long', day: 'numeric' })
}

export function formatPriceRange(min, max) {
  const n = (v) => Number(v).toLocaleString('en-US')
  if (min != null && max != null && Number(max) !== Number(min)) return `NT$ ${n(min)}–${n(max)}`
  if (min != null) return max == null ? `NT$ ${n(min)} 起` : `NT$ ${n(min)}`
  if (max != null) return `最高 NT$ ${n(max)}`
  return ''
}

// 純文字內文 → 段落陣列（不使用 v-html，避免把資料庫內容當 HTML 執行）
export function paragraphs(text) {
  return String(text || '')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
}
