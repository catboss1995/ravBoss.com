import { describe, it, expect, beforeEach } from 'vitest'
import { setPageMeta, SITE_URL, PAGE_META } from '../../frontend/src/seo.js'
import { createPublicDb } from '../../frontend/src/lib/publicDb'

describe('頁面資訊', () => {
  beforeEach(() => {
    document.head.innerHTML = '<meta name="description"><link rel="canonical"><meta property="og:url"><meta property="og:title"><meta property="og:description">'
  })
  const canonical = () => document.querySelector('link[rel="canonical"]').getAttribute('href')

  it('換頁時標準網址跟著換，結尾固定有斜線', () => {
    setPageMeta(PAGE_META.about, '/about')
    expect(canonical()).toBe(`${SITE_URL}about/`)
    setPageMeta(PAGE_META.about, '/work/3/')
    expect(canonical()).toBe(`${SITE_URL}work/3/`)
    setPageMeta(PAGE_META.home, '/')
    expect(canonical()).toBe(SITE_URL)
  })
  it('沒給路徑時只換標題與描述', () => {
    setPageMeta(PAGE_META.about, '/about')
    setPageMeta({ title: '師徒', description: 'x' })
    expect(document.title).toBe('師徒｜RavBoss')
    expect(canonical()).toBe(`${SITE_URL}about/`)
  })
  it('每頁都有不重複的描述', () => {
    const d = Object.entries(PAGE_META).filter(([k]) => k !== 'not-found').map(([, v]) => v.description)
    expect(new Set(d).size).toBe(d.length)
  })
})

describe('公開頁資料連線', () => {
  it('沒設定或放了 secret key 就不連線', () => {
    expect(createPublicDb('', '')).toBe(null)
    expect(createPublicDb('https://x.supabase.co', 'sb_secret_abc')).toBe(null)
  })
  it('圖片網址與 supabase-js 產生的相同', () => {
    expect(createPublicDb('https://x.supabase.co/', 'sb_publishable_a').publicUrl('seed/a b.webp')).toBe('https://x.supabase.co/storage/v1/object/public/media/seed/a%20b.webp')
  })
})
