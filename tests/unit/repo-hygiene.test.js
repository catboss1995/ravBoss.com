// 防止假資料、佔位圖、舊帳密守衛與舊信箱再被加回來
import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs'
import { join } from 'node:path'

const root = join(__dirname, '..', '..')
function walk(dir) {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n)
    return statSync(p).isDirectory() ? walk(p) : [p]
  })
}
const sources = [...walk(join(root, 'frontend/src')), join(root, 'index.html')].filter((f) => /\.(vue|js|scss|html)$/.test(f))
const text = sources.map((f) => [f, readFileSync(f, 'utf8')])

describe('repo hygiene', () => {
  it.each([
    ['picsum.photos'],
    ['via.placeholder'],
    ['placehold.co'],
    ['example.com'],
    ['aol.com'],
    ['emailjs'],
    ["localStorage.getItem('token')"],
    ['SERVICE_ROLE_KEY'],
    ['/api/']
  ])('前端原始碼不含 %s', (needle) => {
    const hits = text.filter(([, t]) => t.toLowerCase().includes(needle.toLowerCase())).map(([f]) => f)
    expect(hits).toEqual([])
  })

  it('舊後端、假登入與建立管理員的腳本已移除', () => {
    for (const p of ['backend', 'config/images.js', 'frontend/src/services/api.js', 'frontend/src/views/Login.vue', 'frontend/src/views/Dashboard.vue']) {
      expect(existsSync(join(root, p)), p).toBe(false)
    }
  })
})
