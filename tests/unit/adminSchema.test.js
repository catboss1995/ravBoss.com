import { describe, it, expect } from 'vitest'
import { sectionByKey, normalizeRow, validateRow } from '../../frontend/src/components/admin/adminSchema'
import { storagePathFor, moveItem, imagePathsOf, orderChanges } from '../../frontend/src/services/admin'

const works = sectionByKey.works

describe('adminSchema', () => {
  it('normalizeRow 整理空字串、數字、標籤、相簿', () => {
    const row = normalizeRow(works, {
      title: '  貓 ',
      year: '2024',
      tags: '原創, 貓，厚塗',
      medium: '',
      gallery: [{ type: 'youtube', url: ' https://youtu.be/GoS0W3mMUUg ', title: '' }, { type: 'image', url: '' }],
      is_featured: 1,
      license_status: 'original'
    })
    expect(row.title).toBe('貓')
    expect(row.year).toBe(2024)
    expect(row.tags).toEqual(['原創', '貓', '厚塗'])
    expect(row.medium).toBeNull()
    expect(row.gallery).toEqual([{ type: 'youtube', url: 'https://youtu.be/GoS0W3mMUUg', title: '' }])
    expect(row.is_featured).toBe(true)
  })

  it('授權未確認的作品不能上架', () => {
    const errs = validateRow(works, normalizeRow(works, { title: 'x', license_status: 'pending', is_published: true }))
    expect(errs.join()).toMatch(/授權/)
    expect(validateRow(works, normalizeRow(works, { title: 'x', license_status: 'original', is_published: true }))).toEqual([])
  })

  it('必填與網址檢查', () => {
    const p = sectionByKey.products
    expect(validateRow(p, normalizeRow(p, { name: '' })).join()).toMatch(/必填/)
    expect(validateRow(p, normalizeRow(p, { name: 'a', buy_url: 'javascript:alert(1)' })).join()).toMatch(/http/)
    const partners = sectionByKey.partners
    expect(validateRow(partners, normalizeRow(partners, { name: 'a', links: [{ label: 'IG', url: 'ftp://x' }] })).length).toBe(1)
  })

  it('價目最高價不能小於最低價', () => {
    const s = sectionByKey.commission_prices
    expect(validateRow(s, normalizeRow(s, { name: 'a', price_min: '500', price_max: '100' })).join()).toMatch(/最高價/)
  })
})

describe('services/admin', () => {
  it('storagePathFor 只收圖片、限制大小、清理資料夾名稱', () => {
    expect(storagePathFor({ type: 'image/webp', size: 10 }, 'works', 1700000000000, 0.5)).toMatch(/^works\/1700000000000-\w+\.webp$/)
    expect(storagePathFor({ type: 'image/png', size: 10 }, '../etc', 1, 0.5)).toMatch(/^etc\//)
    expect(() => storagePathFor({ type: 'application/pdf', size: 10 }, 'x')).toThrow(/只接受/)
    expect(() => storagePathFor({ type: 'image/png', size: 11 * 1024 * 1024 }, 'x')).toThrow(/10 MB/)
  })

  it('orderChanges 只回傳順序有變的列', () => {
    expect(orderChanges([{ id: 6, sort_order: 20 }, { id: 1, sort_order: 10 }, { id: 3, sort_order: 30 }])).toEqual([
      { id: 6, sort_order: 10 },
      { id: 1, sort_order: 20 }
    ])
  })

  it('moveItem', () => {
    expect(moveItem([1, 2, 3], 0, 1)).toEqual([2, 1, 3])
    expect(moveItem([1, 2, 3], 0, -1)).toEqual([1, 2, 3])
  })

  it('imagePathsOf 收集主圖與相簿圖', () => {
    expect(
      imagePathsOf(works, {
        image_path: 'works/a.webp',
        gallery: [{ type: 'image', url: 'works/b.webp' }, { type: 'youtube', url: 'https://youtu.be/x' }]
      })
    ).toEqual(['works/a.webp', 'works/b.webp'])
  })

  it('相簿分類的圖可能沿用作品圖：刪除或換圖時不刪 Storage 檔', () => {
    expect(imagePathsOf(sectionByKey.portfolio_categories, { image_path: 'seed/works/sceneB.webp' })).toEqual([])
  })

  it('完成日期：空白存成 null，日期只留 YYYY-MM-DD', () => {
    expect(normalizeRow(works, { title: 'a', completed_on: '' }).completed_on).toBe(null)
    expect(normalizeRow(works, { title: 'a', completed_on: '2022-02-06' }).completed_on).toBe('2022-02-06')
  })
})
