// 建置後處理：讓 GitHub Pages 上的 SPA 路由重新整理時不壞，並讓搜尋引擎和社群分享看得到各頁資訊。
// 1. 每個已知路由產生 <route>/index.html（回 200，帶該頁的標題、描述與分享資訊）
// 2. 已上架的作品各產生 work/<id>/index.html，分享時顯示作品名稱和圖（讀不到資料庫就略過，不影響建置）
// 3. 404.html = index.html，未知路徑交給 Vue Router 的 NotFound 頁
// 4. sitemap.xml
import { copyFileSync, mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { loadEnv } from 'vite'
import { SITE_URL, metaFor, fullTitle } from '../frontend/src/seo.js'

const dist = 'dist'
const index = join(dist, 'index.html')
if (!existsSync(index)) throw new Error('dist/index.html 不存在，請先 vite build')
const template = readFileSync(index, 'utf8')

const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

function replaceOnce(html, pattern, value) {
  if (!pattern.test(html)) throw new Error(`index.html 找不到 ${pattern}`)
  return html.replace(pattern, (_, before, after) => before + esc(value) + after)
}

function render({ title, description, path, image, noindex }) {
  const url = SITE_URL + path
  let html = template
  html = replaceOnce(html, /(<title>)[^<]*(<\/title>)/, fullTitle(title))
  html = replaceOnce(html, /(<meta name="description" content=")[^"]*(")/, description)
  html = replaceOnce(html, /(<link rel="canonical" href=")[^"]*(")/, url)
  html = replaceOnce(html, /(<meta property="og:title" content=")[^"]*(")/, fullTitle(title))
  html = replaceOnce(html, /(<meta property="og:description" content=")[^"]*(")/, description)
  html = replaceOnce(html, /(<meta property="og:url" content=")[^"]*(")/, url)
  if (image) html = replaceOnce(html, /(<meta property="og:image" content=")[^"]*(")/, image)
  if (noindex) html = html.replace('</head>', '    <meta name="robots" content="noindex" />\n</head>')
  return html
}

function writePage(path, html) {
  mkdirSync(join(dist, path), { recursive: true })
  writeFileSync(join(dist, path, 'index.html'), html)
}

async function publishedWorks() {
  const env = { ...loadEnv('production', process.cwd(), 'VITE_'), ...process.env }
  const base = env.VITE_SUPABASE_URL
  const key = env.VITE_SUPABASE_ANON_KEY
  if (!base || !key) return []
  try {
    const res = await fetch(
      `${base}/rest/v1/works?select=id,title,description,image_path&is_published=eq.true&order=sort_order,id`,
      { headers: { apikey: key }, signal: AbortSignal.timeout(15000) }
    )
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return (await res.json()).map((w) => ({
      ...w,
      image: !w.image_path
        ? null
        : /^https?:\/\//i.test(w.image_path)
          ? w.image_path
          : `${base}/storage/v1/object/public/media/${w.image_path.split('/').map(encodeURIComponent).join('/')}`
    }))
  } catch (e) {
    console.warn(`spa-fallback: 讀不到作品清單，略過作品頁（${e.message}）`)
    return []
  }
}

const routes = ['about', 'portfolio', 'commission', 'board', 'store', 'links', 'terms', 'news']
for (const r of routes) writePage(r, render({ ...metaFor(r), path: `${r}/` }))
writePage('admin', render({ ...metaFor('home'), title: '內容管理', path: 'admin/', noindex: true }))

const works = await publishedWorks()
for (const w of works) {
  const description = (w.description || '').replace(/\s+/g, ' ').trim().slice(0, 150) || metaFor('portfolio').description
  writePage(`work/${Number(w.id)}`, render({ title: w.title, description, path: `work/${Number(w.id)}/`, image: w.image }))
}

copyFileSync(index, join(dist, '404.html'))

const paths = ['', ...routes.map((r) => `${r}/`), ...works.map((w) => `work/${Number(w.id)}/`)]
writeFileSync(
  join(dist, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths
    .map((p) => `  <url><loc>${esc(SITE_URL + p)}</loc></url>`)
    .join('\n')}\n</urlset>\n`
)
console.log(`spa-fallback: ${routes.length + 1} 個路由、${works.length} 件作品 + 404.html + sitemap.xml`)
