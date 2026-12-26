import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import mediaSizes from './scripts/media-sizes.mjs'

// 部署路徑：正式站在 https://ravboss.tw/（Cloudflare Pages），所以是根目錄；要放到子路徑時用 SITE_BASE 覆寫。
const base = process.env.SITE_BASE || '/'

export default defineConfig({
  plugins: [vue(), mediaSizes()],
  base,
  // 原始碼在 frontend/；不經打包、原樣複製到 dist 的靜態檔（robots.txt、CNAME 等）放 frontend/public
  publicDir: 'frontend/public',
  server: {
    port: 5173
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    assetsDir: 'assets'
  },
  test: {
    include: ['tests/**/*.test.js'],
    environment: 'jsdom',
    environmentMatchGlobs: [['tests/db/**', 'node']],
    testTimeout: 30000
  }
})
