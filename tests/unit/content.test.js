import { describe, it, expect, vi, beforeEach } from 'vitest'

// 假的 supabase client：記錄查詢條件並回傳指定結果
const state = { result: { data: [], error: null }, calls: [] }
function builder() {
  const q = {
    select: (...a) => (state.calls.push(['select', ...a]), q),
    eq: (...a) => (state.calls.push(['eq', ...a]), q),
    order: (...a) => (state.calls.push(['order', ...a]), q),
    limit: (...a) => (state.calls.push(['limit', ...a]), q),
    maybeSingle: () => (state.calls.push(['maybeSingle']), q),
    then: (res, rej) => Promise.resolve(state.result).then(res, rej)
  }
  return q
}
vi.mock('../../frontend/src/lib/supabase', () => ({
  MEDIA_BUCKET: 'media',
  supabase: {
    from: (t) => (state.calls.push(['from', t]), builder()),
    storage: { from: (b) => ({ getPublicUrl: (p) => ({ data: { publicUrl: `https://cdn.test/${b}/${p}` } }) }) }
  }
}))

const c = await import('../../frontend/src/services/content')

beforeEach(() => {
  state.result = { data: [], error: null }
  state.calls = []
})

describe('services/content', () => {
  it('只查已上架資料', async () => {
    state.result = { data: [{ id: 1 }], error: null }
    const r = await c.listWorks()
    expect(r).toEqual({ status: 'ok', items: [{ id: 1 }] })
    expect(state.calls).toContainEqual(['eq', 'is_published', true])
  })

  it('沒資料 → empty；錯誤 → error；都不回退假資料', async () => {
    expect((await c.listPosts()).status).toBe('empty')
    state.result = { data: null, error: { message: 'boom' } }
    const r = await c.listProducts()
    expect(r.status).toBe('error')
    expect(r.items).toEqual([])
  })

  it('fetch 直接丟例外也當成 error', async () => {
    state.result = Promise.reject(new Error('network'))
    state.result.catch(() => {})
    expect((await c.listPartners()).status).toBe('error')
  })

  it('getWork 找不到 → notfound', async () => {
    state.result = { data: null, error: null }
    expect((await c.getWork(99)).status).toBe('notfound')
  })

  it('mediaUrl：Storage 路徑轉公開網址，外部網址原樣', () => {
    expect(c.mediaUrl('seed/works/c.webp')).toBe('https://cdn.test/media/seed/works/c.webp')
    expect(c.mediaUrl('https://a.b/c.jpg')).toBe('https://a.b/c.jpg')
    expect(c.mediaUrl(null)).toBeNull()
  })

  it('youtubeEmbedUrl', () => {
    expect(c.youtubeEmbedUrl('https://youtu.be/GoS0W3mMUUg')).toBe('https://www.youtube-nocookie.com/embed/GoS0W3mMUUg')
    expect(c.youtubeEmbedUrl('https://www.youtube.com/watch?v=GoS0W3mMUUg&t=3')).toContain('GoS0W3mMUUg')
    expect(c.youtubeEmbedUrl('https://evil.test/x')).toBeNull()
  })

  it('safeUrl 擋掉 javascript: 之類的連結', () => {
    expect(c.safeUrl('javascript:alert(1)')).toBeNull()
    expect(c.safeUrl(' https://shopee.tw/x ')).toBe('https://shopee.tw/x')
  })

  it('formatPriceRange', () => {
    expect(c.formatPriceRange(800, 1500)).toBe('NT$ 800–1,500')
    expect(c.formatPriceRange(800, null)).toBe('NT$ 800 起')
    expect(c.formatPriceRange(null, null)).toBe('')
  })

  it('paragraphs 以空行分段', () => {
    expect(c.paragraphs('a\nb\n\n c ')).toEqual(['a\nb', 'c'])
  })
})

describe('逾時', () => {
  it('請求一直沒回應時回 error', async () => {
    vi.useFakeTimers()
    state.result = new Promise(() => {})
    const p = c.listWorks()
    await vi.advanceTimersByTimeAsync(c.REQUEST_TIMEOUT_MS + 1)
    expect((await p).status).toBe('error')
    vi.useRealTimers()
  })
})
