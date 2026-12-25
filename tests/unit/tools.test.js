import { describe, it, expect, vi, afterEach } from 'vitest'
import { listTools, toTools } from '../../frontend/src/services/tools'

const app = { id: 'a-b', name: 'A', summary: 's', icon: 'assets/icons/a.png', screenshots: [{ src: 'assets/screenshots/a.webp', caption: 'c' }], homepage: 'https://x.test/', updated: '2026-12-01' }
afterEach(() => vi.unstubAllGlobals())

describe('零件鋪資料', () => {
  it('整理成市集要用的欄位', () => {
    const [t] = toTools({ software: [app] })
    expect(t.url).toBe('https://catboss-parts.pages.dev/software-a-b')
    expect(t.thumb).toBe('https://catboss-parts.pages.dev/assets/screenshots/sm/a.webp')
    expect(t.platforms).toEqual([])
  })
  it('不收奇怪的 id、圖片路徑與連結', () => {
    expect(toTools({ software: [{ ...app, id: '../x' }, null, { id: 'x' }] })).toEqual([])
    const [t] = toTools({ software: [{ ...app, icon: 'https://evil.test/a.png', homepage: 'javascript:alert(1)', screenshots: [{ src: 'assets/../../x.png' }] }] })
    expect([t.icon, t.homepage, t.image, t.thumb]).toEqual([null, null, null, null])
    expect(toTools(null)).toEqual([])
  })
  it('零件鋪連不上時改用建置時的備份，都沒有就回空清單', async () => {
    const saved = toTools({ software: [app] })
    vi.stubGlobal('fetch', vi.fn(async (u) => (u === '/x/tools.json' ? { ok: true, json: async () => saved } : { ok: false, status: 500 })))
    expect(await listTools('/x/')).toEqual(saved)
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline') }))
    expect(await listTools('/x/')).toEqual([])
  })
})
