// 建置後處理：讓靜態主機（Cloudflare Pages）上的 SPA 路由重新整理時不壞，並讓搜尋引擎和社群分享看得到各頁資訊。
// 1. 每個已知路由產生 <route>/index.html（回 200，帶該頁的標題、描述與分享資訊）
// 2. 已上架的作品各產生 work/<id>/index.html，分享時顯示作品名稱和圖（讀不到資料庫就略過，不影響建置）
// 3. 404.html = index.html，未知路徑交給 Vue Router 的 NotFound 頁
// 4. sitemap.xml（含作品圖與更新日期；還沒有內容的頁面不列）
// 每頁都帶真實內容與結構化資料，見 scripts/prerender.mjs
// 5. site-icons.json：沒有頭像的夥伴，讀對方網頁宣告的圖示網址（讀不到就略過，瀏覽器會再試預設位置）
// 6. tools.json：零件鋪軟體清單的備份
import { mkdirSync, existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { loadEnv } from 'vite'
import { SITE_URL, metaFor, fullTitle } from '../frontend/src/seo.js'
import { esc, bodies, navHtml, pageLd, staticPages, workBody, workLd } from './prerender.mjs'
import { fetchTools } from '../frontend/src/services/tools.js'
import { ownSites, pickIcon } from '../frontend/src/services/siteIcon.js'

const dist = 'dist'
const index = join(dist, 'index.html')
if (!existsSync(index)) throw new Error('dist/index.html 不存在，請先 vite build')
const template = readFileSync(index, 'utf8')

function replaceOnce(html, pattern, value) {
  if (!pattern.test(html)) throw new Error(`index.html 找不到 ${pattern}`)
  return html.replace(pattern, (_, before, after) => before + esc(value) + after)
}

const env = { ...loadEnv('production', process.cwd(), 'VITE_'), ...process.env }
const base = env.VITE_SUPABASE_URL
const key = env.VITE_SUPABASE_ANON_KEY

// 該頁一定會用到的程式和第一屏大圖，跟主程式同時下載，不必等主程式跑完才發現
const files = readdirSync(join(dist, 'assets'))
const PRELOAD = {
  portfolio: ['Portfolio', 'all'], commission: ['Commission', 'tex-planks'], terms: ['Terms', 'tex-parchment'], about: ['About', 'me-520'],
  board: ['Board'], store: ['Store'], links: ['Links'], news: ['News'], work: ['WorkDetail']
}
function preloads(name) {
  const publicBase = (template.match(/src="([^"]*)assets\/index-/) || [, '/'])[1]
  return (PRELOAD[name] || [])
    .flatMap((n) => files.filter((f) => new RegExp(`^${n}-[0-9a-f]{8}\\.(js|css|webp)$`).test(f)))
    .map((f) => {
      const href = `${publicBase}assets/${f}`
      if (f.endsWith('.js')) return `<link rel="modulepreload" crossorigin href="${href}">`
      return f.endsWith('.css') ? `<link rel="stylesheet" href="${href}">` : `<link rel="preload" as="image" fetchpriority="high" href="${href}">`
    })
}

// 作品頁的主圖（和 WorkDetail.vue 用同一張縮圖）跟網頁同時開始下載
const thumbs = JSON.parse(readFileSync('frontend/src/services/thumbs.json', 'utf8'))
function heroOf(path, original) {
  if (!path || !original) return null
  const publicBase = (template.match(/src="([^"]*)assets\/index-/) || [, '/'])[1]
  if ((thumbs[path] || []).includes(1400)) return `${publicBase}thumbs/${path.replace(/\//g, '__').replace(/\.\w+$/, '')}-1400.webp`
  return /_s\.\w+$/.test(path) ? original.replace(/\.\w+$/, '.1400.webp') : original
}

function render({ title, description, path, image, imageAlt, noindex, body, ld, hero }) {
  const url = SITE_URL + path
  let html = template
  html = replaceOnce(html, /(<title>)[^<]*(<\/title>)/, fullTitle(title))
  html = replaceOnce(html, /(<meta name="description" content=")[^"]*(")/, description)
  html = replaceOnce(html, /(<link rel="canonical" href=")[^"]*(")/, url)
  html = replaceOnce(html, /(<meta property="og:title" content=")[^"]*(")/, fullTitle(title))
  html = replaceOnce(html, /(<meta property="og:description" content=")[^"]*(")/, description)
  html = replaceOnce(html, /(<meta property="og:url" content=")[^"]*(")/, url)
  if (image) {
    html = replaceOnce(html, /(<meta property="og:image" content=")[^"]*(")/, image)
    html = replaceOnce(html, /(<meta property="og:image:alt" content=")[^"]*(")/, imageAlt || title)
    html = html.replace(/\s*<meta property="og:image:(width|height)"[^>]*>/g, '')
  }
  // 提早連到資料庫，內容少等一趟連線
  if (base) html = html.replace('</head>', () => `    <link rel="preconnect" href="${esc(new URL(base).origin)}" crossorigin>\n</head>`)
  const early = preloads(path.split('/')[0])
  if (hero) early.push(`<link rel="preload" as="image" fetchpriority="high" href="${esc(hero)}">`)
  if (early.length) html = html.replace('</head>', () => `    ${early.join('\n    ')}\n</head>`)
  if (ld) html = html.replace('</head>', () => `    ${ld}\n</head>`)
  // 內容先收起來，避免 Vue 啟動前閃一下；關掉 JavaScript 時會直接顯示
  if (body) {
    html = html
      .replace('</head>', '    <style>.prerender{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}</style>\n    <noscript><style>.prerender{position:static;width:auto;height:auto;max-width:800px;margin:2rem auto;padding:0 1rem;clip-path:none}</style></noscript>\n</head>')
      .replace('<div id="app"></div>', () => `<div id="app"><div class="prerender">${body}${navHtml()}</div></div>`)
  }  if (noindex) html = html.replace('</head>', '    <meta name="robots" content="noindex" />\n</head>')
  return html
}

function writePage(path, html) {
  mkdirSync(join(dist, path), { recursive: true })
  writeFileSync(join(dist, path, 'index.html'), html)
}

async function published(table, order = 'sort_order,id') {
  if (!base || !key) return []
  try {
    const res = await fetch(`${base}/rest/v1/${table}?select=*&is_published=eq.true&order=${order}`, {
      headers: { apikey: key },
      signal: AbortSignal.timeout(15000)
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return await res.json()
  } catch (e) {
    console.warn(`spa-fallback: 讀不到 ${table}，略過（${e.message}）`)
    return []
  }
}
const mediaUrl = (path) =>
  !path ? null : /^https?:\/\//i.test(path) ? path : `${base}/storage/v1/object/public/media/${path.split('/').map(encodeURIComponent).join('/')}`

async function siteIcons(partners) {
  const icons = {}
  const urls = partners.filter((p) => !p.avatar_path).flatMap((p) => (Array.isArray(p.links) ? p.links : []).map((l) => l.url))
  await Promise.all(
    ownSites(urls).map(async (url) => {
      try {
        const page = await fetch(url, { signal: AbortSignal.timeout(10000) })
        const icon = page.ok && pickIcon(await page.text(), page.url)
        if (icon) icons[url] = icon
      } catch { /* 對方網站連不上就略過 */ }
    })
  )
  return icons
}

const [works, partners, announcements, posts, products, prices, tools, pages] = await Promise.all([
  published('works'),
  published('partners'),
  published('announcements', 'published_at.desc'),
  published('posts', 'published_at.desc'),
  published('products'),
  published('commission_prices'),
  fetchTools().catch((e) => {
    console.warn(`spa-fallback: 讀不到零件鋪，略過（${e.message}）`)
    return []
  }),
  staticPages({ about: 'About', terms: 'Terms', commission: 'Commission' }).catch((e) => {
    console.warn(`spa-fallback: 頁面內容預先輸出失敗，改用簡短描述（${e.message}）`)
    return {}
  })
])
for (const w of works) w.image = mediaUrl(w.image_path)
const data = { works, partners, announcements, posts, products, prices, tools }
const body = bodies(data, pages)

const routes = ['about', 'portfolio', 'commission', 'board', 'store', 'links', 'terms', 'news']
for (const r of routes) writePage(r, render({ ...metaFor(r), path: `${r}/`, body: body[r], ld: pageLd(r, data, pages) }))
writePage('admin', render({ ...metaFor('home'), title: '內容管理', path: 'admin/', noindex: true }))

for (const w of works) {
  const id = Number(w.id)
  const description = (w.description || '').replace(/\s+/g, ' ').trim().slice(0, 150) || metaFor('portfolio').description
  writePage(`work/${id}`, render({ title: w.title, description, path: `work/${id}/`, image: w.image, hero: heroOf(w.image_path, w.image), body: workBody(w), ld: workLd(w, pages) }))
}

// 零件鋪連不上時，公會市集改用這份
writeFileSync(join(dist, 'tools.json'), JSON.stringify(tools))
writeFileSync(join(dist, 'site-icons.json'), JSON.stringify(await siteIcons(partners)))

// 未知網址：不收錄，也不要宣稱自己是首頁
writeFileSync(
  join(dist, '404.html'),
  render({ ...metaFor('not-found'), path: '', noindex: true }).replace(/\s*<link rel="canonical"[^>]*>/, '')
)
writePage('', render({ ...metaFor('home'), path: '', body: body.home, ld: pageLd('home', data, pages) }))

const empty = { board: announcements, store: [...products, ...tools.map((t) => ({ updated_at: t.updated }))], news: posts }
const day = (rows) => rows.map((r) => r.updated_at).filter(Boolean).sort().pop()?.slice(0, 10)
const entries = [
  { path: '', lastmod: day([...works, ...announcements]) },
  ...routes.filter((r) => !empty[r] || empty[r].length).map((r) => ({ path: `${r}/`, lastmod: day({ portfolio: works, commission: prices, links: partners, ...empty }[r] || []) })),
  ...works.map((w) => ({ path: `work/${Number(w.id)}/`, lastmod: day([w]), image: w.image }))
]
writeFileSync(
  join(dist, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${entries
    .map((e) => `  <url><loc>${esc(SITE_URL + e.path)}</loc>${e.lastmod ? `<lastmod>${e.lastmod}</lastmod>` : ''}${e.image ? `<image:image><image:loc>${esc(e.image)}</image:loc></image:image>` : ''}</url>`)
    .join('\n')}\n</urlset>\n`
)
console.log(`spa-fallback: ${routes.length + 1} 個路由、${works.length} 件作品 + 404.html + sitemap.xml（${entries.length} 個網址）`)
