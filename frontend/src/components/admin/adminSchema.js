// 後台各區塊的欄位定義。AdminSection / AdminForm 依這份設定產生列表與表單。
// 欄位型別：text, textarea, number, url, bool, select, tags, date, datetime, image, gallery, links
import { LICENSE_LABELS } from '../../services/content'

export const PUBLISHABLE_LICENSES = ['original', 'commission_ok', 'fanart']

export const sections = [
  {
    key: 'works',
    label: '冒險相簿',
    hint: '作品',
    icon: 'fa-images',
    table: 'works',
    titleField: 'title',
    subtitle: (r) => [r.category, r.year, LICENSE_LABELS[r.license_status]].filter(Boolean).join('・'),
    imageField: 'image_path',
    // 授權未確認不能上架（資料庫也有同樣的限制）
    canPublish: (r) => PUBLISHABLE_LICENSES.includes(r.license_status),
    publishBlockedReason: '授權狀態是「授權確認中」或「不公開」的作品不能上架，請先改授權狀態。',
    defaults: () => ({ license_status: 'pending', tags: [], gallery: [], is_featured: false, is_published: false }),
    fields: [
      { key: 'title', label: '標題', type: 'text', required: true },
      { key: 'image_path', label: '主圖', type: 'image', folder: 'works' },
      { key: 'category', label: '分類', type: 'text', suggest: true, placeholder: '例如：場景插畫、人物插畫' },
      { key: 'tags', label: '標籤', type: 'tags', placeholder: '用逗號分隔，例如：原創, 貓' },
      { key: 'year', label: '年份', type: 'number', min: 1900, max: 2200 },
      { key: 'medium', label: '媒材／軟體', type: 'text', placeholder: '例如：Clip Studio Paint' },
      { key: 'dimensions', label: '尺寸', type: 'text', placeholder: '例如：3000×2000 px、A5 紙本' },
      { key: 'completed_on', label: '完成日期（可留空）', type: 'date' },
      { key: 'duration', label: '製作時間（可留空）', type: 'text', placeholder: '例如：約 15 天' },
      { key: 'description', label: '說明', type: 'textarea' },
      { key: 'process', label: '創作過程', type: 'textarea' },
      { key: 'gallery', label: '相關圖片與影片', type: 'gallery', folder: 'works' },
      {
        key: 'license_status',
        label: '授權狀態',
        type: 'select',
        options: Object.entries(LICENSE_LABELS).map(([value, label]) => ({ value, label })),
        help: '委託圖要先取得委託人同意公開；未確認前請保持「授權確認中」。'
      },
      { key: 'is_featured', label: '精選（顯示在首頁）', type: 'bool' },
      { key: 'is_published', label: '上架', type: 'bool' }
    ]
  },
  {
    key: 'portfolio_categories',
    label: '相簿分類',
    hint: '分類圖卡',
    icon: 'fa-layer-group',
    table: 'portfolio_categories',
    titleField: 'name',
    subtitle: () => '',
    imageField: 'image_path',
    // 分類圖常直接沿用作品圖：刪除分類或換圖時不刪 Storage 裡的檔案
    keepFiles: true,
    defaults: () => ({ is_published: true }),
    fields: [
      {
        key: 'name',
        label: '分類名稱',
        type: 'text',
        required: true,
        help: '要和作品的「分類」一字不差；「全部」代表全部作品。'
      },
      { key: 'image_path', label: '分類圖', type: 'image', folder: 'categories' },
      { key: 'is_published', label: '上架', type: 'bool' }
    ]
  },
  {
    key: 'posts',
    label: '冒險日誌',
    hint: '文章',
    icon: 'fa-scroll',
    table: 'posts',
    titleField: 'title',
    subtitle: (r) => [r.category, r.published_at && new Date(r.published_at).toLocaleDateString('zh-TW')].filter(Boolean).join('・'),
    imageField: 'cover_path',
    defaults: () => ({ tags: [], body: '', is_published: false, published_at: new Date().toISOString() }),
    fields: [
      { key: 'title', label: '標題', type: 'text', required: true },
      { key: 'cover_path', label: '封面圖', type: 'image', folder: 'posts' },
      { key: 'category', label: '分類', type: 'text', suggest: true },
      { key: 'tags', label: '標籤', type: 'tags' },
      { key: 'excerpt', label: '摘要（列表顯示，可留空）', type: 'textarea', rows: 2 },
      { key: 'body', label: '內文', type: 'textarea', rows: 12, help: '純文字，空一行就是新段落。' },
      { key: 'published_at', label: '發布時間', type: 'datetime' },
      { key: 'is_featured', label: '精選（日誌頁最上方的大卡，取第一篇）', type: 'bool' },
      { key: 'is_published', label: '上架', type: 'bool' }
    ]
  },
  {
    key: 'products',
    label: '公會市集',
    hint: '商品',
    icon: 'fa-store',
    table: 'products',
    titleField: 'name',
    subtitle: (r) => [r.category, r.price != null && `NT$ ${r.price}`].filter(Boolean).join('・'),
    imageField: 'image_path',
    defaults: () => ({ is_published: false }),
    fields: [
      { key: 'name', label: '商品名稱', type: 'text', required: true },
      { key: 'image_path', label: '商品圖', type: 'image', folder: 'products' },
      { key: 'price', label: '價格（新台幣，可留空）', type: 'number', min: 0 },
      { key: 'category', label: '分類', type: 'text', suggest: true },
      { key: 'description', label: '說明', type: 'textarea' },
      { key: 'buy_url', label: '外部購買連結', type: 'url', placeholder: 'https://…', help: '例如蝦皮、BOOTH、Pinkoi 的商品頁。' },
      { key: 'is_published', label: '上架', type: 'bool' }
    ]
  },
  {
    key: 'announcements',
    label: '布告總覽',
    hint: '公告',
    icon: 'fa-thumbtack',
    table: 'announcements',
    titleField: 'title',
    subtitle: (r) => [r.is_important && '重要', r.category, r.published_at && new Date(r.published_at).toLocaleDateString('zh-TW')].filter(Boolean).join('・'),
    imageField: 'image_path',
    defaults: () => ({ tags: [], is_important: false, is_published: false, published_at: new Date().toISOString() }),
    fields: [
      { key: 'title', label: '標題', type: 'text', required: true },
      { key: 'summary', label: '摘要（卡片上顯示）', type: 'textarea', rows: 2 },
      { key: 'body', label: '內文', type: 'textarea', rows: 8 },
      { key: 'category', label: '分類', type: 'text', suggest: true, placeholder: '例如：場次、委託、作品' },
      { key: 'tags', label: '標籤', type: 'tags' },
      { key: 'image_path', label: '圖片', type: 'image', folder: 'announcements' },
      { key: 'link_url', label: '相關連結', type: 'url', placeholder: 'https://…' },
      { key: 'reward', label: '布告右下角小字（可留空）', type: 'text', placeholder: '例如：限時 3 天、名額 5 位' },
      { key: 'is_important', label: '重要（置頂）', type: 'bool' },
      { key: 'published_at', label: '發布時間', type: 'datetime' },
      { key: 'is_published', label: '上架', type: 'bool' }
    ]
  },
  {
    key: 'partners',
    label: '商會夥伴',
    hint: '名片',
    icon: 'fa-handshake',
    table: 'partners',
    titleField: 'name',
    subtitle: (r) => r.subtitle || '',
    imageField: 'avatar_path',
    defaults: () => ({ links: [], is_published: false }),
    fields: [
      { key: 'name', label: '名稱', type: 'text', required: true },
      { key: 'subtitle', label: '小標', type: 'text' },
      { key: 'tagline', label: '一句話介紹', type: 'text' },
      { key: 'avatar_path', label: '頭像／Logo（可留空，留空會自動用對方網站的圖示）', type: 'image', folder: 'partners' },
      { key: 'card_bg_path', label: '名片背景圖（可留空，留空用漸層色）', type: 'image', folder: 'partners' },
      { key: 'links', label: '連結', type: 'links' },
      { key: 'ad_title', label: '宣傳區塊標題', type: 'text' },
      { key: 'ad_url', label: '宣傳區塊連結', type: 'url', placeholder: 'https://…' },
      { key: 'ad_image_path', label: '宣傳圖', type: 'image', folder: 'partners' },
      { key: 'is_published', label: '上架', type: 'bool', help: '第三方的圖片與介紹，請先取得對方同意再上架。' }
    ]
  },
  {
    key: 'commission_prices',
    label: '鐵匠鋪價目',
    hint: '價目',
    icon: 'fa-hammer',
    table: 'commission_prices',
    titleField: 'name',
    subtitle: (r) =>
      [r.price_min != null && `NT$ ${r.price_min}`, r.price_max != null && `– ${r.price_max}`, r.note].filter(Boolean).join(' '),
    defaults: () => ({ is_published: true }),
    fields: [
      { key: 'name', label: '項目名稱', type: 'text', required: true },
      { key: 'price_min', label: '最低價（可留空）', type: 'number', min: 0 },
      { key: 'price_max', label: '最高價（可留空）', type: 'number', min: 0 },
      { key: 'note', label: '備註', type: 'text', placeholder: '例如：另加 50% 費用' },
      { key: 'is_published', label: '上架', type: 'bool' }
    ]
  }
]

export const sectionByKey = Object.fromEntries(sections.map((s) => [s.key, s]))

// 表單送出前整理資料：空字串轉 null、數字轉型、標籤與連結清理
export function normalizeRow(section, row) {
  const out = { ...row }
  for (const f of section.fields) {
    let v = out[f.key]
    switch (f.type) {
      case 'text':
      case 'textarea':
      case 'url':
      case 'image':
      case 'select':
        v = typeof v === 'string' ? v.trim() : v
        if (v === '') v = null
        if (f.key === 'body' && v == null) v = ''
        break
      case 'number':
        v = v === '' || v == null ? null : Number(v)
        if (Number.isNaN(v)) v = null
        break
      case 'bool':
        v = Boolean(v)
        break
      case 'tags':
        v = (Array.isArray(v) ? v : String(v || '').split(/[,，、]/))
          .map((t) => String(t).trim())
          .filter(Boolean)
        break
      case 'links':
        v = (v || [])
          .map((l) => ({ label: String(l.label || '').trim(), url: String(l.url || '').trim() }))
          .filter((l) => l.label || l.url)
        break
      case 'gallery':
        v = (v || [])
          .map((g) => ({ type: g.type === 'youtube' ? 'youtube' : 'image', url: String(g.url || '').trim(), title: String(g.title || '').trim() }))
          .filter((g) => g.url)
        break
      case 'datetime':
        v = v ? new Date(v).toISOString() : new Date().toISOString()
        break
      case 'date':
        v = typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v) ? v.slice(0, 10) : null
        break
    }
    out[f.key] = v
  }
  return out
}

// 回傳錯誤訊息陣列；空陣列代表可以送出
export function validateRow(section, row) {
  const errors = []
  for (const f of section.fields) {
    const v = row[f.key]
    if (f.required && (v == null || String(v).trim() === '')) errors.push(`「${f.label}」必填`)
    if (f.type === 'url' && v && !/^https?:\/\//i.test(v)) errors.push(`「${f.label}」要以 http:// 或 https:// 開頭`)
    if (f.type === 'links') {
      for (const l of v || []) {
        if (!l.label || !l.url) errors.push('每個連結都要有名稱和網址')
        else if (!/^https?:\/\//i.test(l.url)) errors.push(`連結「${l.label}」要以 http:// 或 https:// 開頭`)
      }
    }
    if (f.type === 'gallery') {
      for (const g of v || []) {
        if (g.type === 'youtube' && !/youtu\.?be/.test(g.url)) errors.push(`「${g.title || g.url}」不是 YouTube 網址`)
      }
    }
  }
  if (section.canPublish && row.is_published && !section.canPublish(row)) errors.push(section.publishBlockedReason)
  if (row.price_min != null && row.price_max != null && Number(row.price_max) < Number(row.price_min)) {
    errors.push('最高價不能小於最低價')
  }
  return [...new Set(errors)]
}
