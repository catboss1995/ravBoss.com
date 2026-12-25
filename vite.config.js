import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import mediaSizes from './scripts/media-sizes.mjs'

// 部署路徑：GitHub Pages 專案頁是 /ravBoss.com/；改用自訂網域（CNAME）時以 SITE_BASE=/ 建置。
const base = process.env.SITE_BASE || '/ravBoss.com/'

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
