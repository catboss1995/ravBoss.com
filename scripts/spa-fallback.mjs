// 建置後處理：讓 GitHub Pages 上的 SPA 路由重新整理時不壞。
// 1. 每個已知路由產生 <route>/index.html（回 200，日後可換成預渲染）
// 2. 404.html = index.html，未知路徑交給 Vue Router 的 NotFound 頁
import { copyFileSync, mkdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'

const dist = 'dist'
const index = join(dist, 'index.html')
if (!existsSync(index)) throw new Error('dist/index.html 不存在，請先 vite build')

const routes = ['about', 'portfolio', 'commission', 'board', 'store', 'links', 'terms', 'news', 'admin']
for (const r of routes) {
  mkdirSync(join(dist, r), { recursive: true })
  copyFileSync(index, join(dist, r, 'index.html'))
}
copyFileSync(index, join(dist, '404.html'))
console.log(`spa-fallback: ${routes.length} 個路由 + 404.html`)
