import { describe, it, expect, vi } from 'vitest'

vi.mock('../../frontend/src/services/content', async (orig) => ({
  ...(await orig()),
  mediaUrl: (p) => (p ? (/^https?:/.test(p) ? p : `https://cdn.test/${p}`) : null)
}))
vi.mock('../../frontend/src/assets/categories/all.webp', () => ({ default: '/assets/all.webp' }))

const { toPortfolioWork, buildCategories, DEFAULT_CATEGORIES, gradientFor } = await import('../../frontend/src/services/portfolio')
const { formatTimeAgo, boardFilters, matchesBoardFilter, rotationFor } = await import('../../frontend/src/services/board')
const { withDefaults } = await import('../../frontend/src/services/categories')

describe('portfolio', () => {
  it('作品列轉成原版欄位，圖庫略過壞資料', () => {
    const w = toPortfolioWork({
      id: 1, title: 'A', image_path: 'a.webp', medium: 'CSP', completed_on: '2022-02-06', duration: '約 15 天',
      license_status: 'commission_ok',
      gallery: [{ type: 'youtube', url: 'https://youtu.be/GoS0W3mMUUg' }, { type: 'youtube', url: 'nope' }, { type: 'image', url: 'b.webp', title: '草稿' }, { type: 'image' }]
    })
    expect(w.image).toBe('https://cdn.test/a.webp')
    expect(w.software).toBe('CSP')
    expect(w.date).toBe('2022年2月6日')
    expect(w.duration).toBe('約 15 天')
    expect(w.license).toBe('委託作品（已獲公開授權）')
    expect(w.gallery).toEqual([
      { type: 'youtube', title: '', embed: 'https://www.youtube-nocookie.com/embed/GoS0W3mMUUg' },
      { type: 'image', title: '草稿', url: 'https://cdn.test/b.webp', thumb: 'https://cdn.test/b.webp', preview: 'https://cdn.test/b.webp' }
    ])
  })

  it('沒有完成日期時退回年份', () => {
    expect(toPortfolioWork({ id: 1, title: 'A', year: 2024 }).date).toBe('2024 年')
    expect(toPortfolioWork({ id: 1, title: 'A' }).date).toBe('')
  })

  it('分類：讀不到後台設定時用原版五個分類，作品的新分類補在後面', () => {
    const cats = buildCategories(null, [{ category: '人物插畫', image: 'x' }, { category: '貓貓', image: 'https://c/cat.webp' }])
    expect(cats.map((c) => c.name)).toEqual([...DEFAULT_CATEGORIES.map((c) => c.name), '貓貓'])
    expect(cats.at(-1).image).toBe('https://c/cat.webp')
    expect(cats[0].fallback).toBe('/assets/all.webp')
  })

  it('分類：有後台設定就照後台的順序與圖片，沒有「全部」會自動補', () => {
    const cats = buildCategories([{ name: '手繪', image_path: 'h.webp' }, { name: '場景插畫', image_path: null }], [])
    expect(cats.map((c) => [c.name, c.image])).toEqual([
      ['全部', '/assets/all.webp'],
      ['手繪', 'https://cdn.test/h.webp'],
      ['場景插畫', null]
    ])
  })

  it('漸層色固定', () => {
    expect(gradientFor('手繪')).toBe(gradientFor('手繪'))
  })
})

describe('board', () => {
  it('原版篩選按鈕在前，公告的新分類補在後面', () => {
    expect(boardFilters([{ category: '場次' }, { category: '作品' }]).map((f) => f.label)).toEqual(['全部', '作品', '活動', '系統', '招募', '場次'])
    expect(matchesBoardFilter({ category: '作品', tags: [] }, '作品')).toBe(true)
    expect(matchesBoardFilter({ category: null, tags: ['活動'] }, '活動')).toBe(true)
    expect(matchesBoardFilter({ category: '作品', tags: [] }, '活動')).toBe(false)
  })

  it('相對時間', () => {
    const now = Date.parse('2026-12-13T12:00:00Z')
    expect(formatTimeAgo('2026-12-13T11:55:00Z', now)).toBe('5 分鐘前')
    expect(formatTimeAgo('2026-12-13T09:00:00Z', now)).toBe('3 小時前')
    expect(formatTimeAgo('2026-12-10T12:00:00Z', now)).toBe('3 天前')
    expect(formatTimeAgo('2026-01-01T12:00:00Z', now)).toMatch(/2026/)
    expect(formatTimeAgo('bad', now)).toBe('')
  })

  it('傾斜角度依 id 固定、在 -1～1 之間', () => {
    const r = Number(rotationFor(42))
    expect(rotationFor(42)).toBe(rotationFor(42))
    expect(r).toBeGreaterThanOrEqual(-1)
    expect(r).toBeLessThanOrEqual(1)
  })

  it('withDefaults', () => {
    expect(withDefaults(['a', 'b'], ['b', null, 'c', 'c'])).toEqual(['a', 'b', 'c'])
  })
})
