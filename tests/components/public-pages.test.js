import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mountAt } from './helpers'

const fixtures = vi.hoisted(() => ({ result: { status: 'empty', items: [] }, commission: null, work: null }))

vi.mock('../../frontend/src/services/content', async (orig) => {
  const real = await orig()
  const list = vi.fn(async () => fixtures.result)
  return {
    ...real,
    mediaUrl: (p) => (p ? `https://cdn.test/${p}` : null),
    listWorks: list,
    listFeaturedWorks: list,
    listPosts: list,
    listProducts: list,
    listAnnouncements: list,
    listPartners: list,
    getWork: vi.fn(async () => fixtures.work),
    getCommission: vi.fn(async () => fixtures.commission)
  }
})

const Portfolio = (await import('../../frontend/src/views/Portfolio.vue')).default
const Store = (await import('../../frontend/src/views/Store.vue')).default
const News = (await import('../../frontend/src/views/News.vue')).default
const Board = (await import('../../frontend/src/views/Board.vue')).default
const Links = (await import('../../frontend/src/views/Links.vue')).default
const WorkDetail = (await import('../../frontend/src/views/WorkDetail.vue')).default
const Commission = (await import('../../frontend/src/views/Commission.vue')).default
const Home = (await import('../../frontend/src/views/Home.vue')).default

const pages = { Portfolio, Store, News, Board, Links }

beforeEach(() => {
  fixtures.result = { status: 'empty', items: [] }
})

describe.each(Object.entries(pages))('%s', (name, page) => {
  it('空的時候顯示空狀態，不出現假資料或佔位圖', async () => {
    const w = await mountAt(page)
    expect(w.find('.content-state').exists()).toBe(true)
    expect(w.html()).not.toMatch(/picsum|placeholder\.com|placehold\.co|example\.com/)
    expect(w.findAll('img').length).toBe(0)
  })

  it('沒設定 Supabase 時也是空狀態', async () => {
    fixtures.result = { status: 'unconfigured', items: [] }
    const w = await mountAt(page)
    expect(w.find('.content-state').text()).not.toMatch(/Supabase|VITE_/)
  })

  it('連不上時顯示錯誤與重新載入按鈕', async () => {
    fixtures.result = { status: 'error', items: [] }
    const w = await mountAt(page)
    expect(w.text()).toContain('暫時連不上內容資料庫')
    expect(w.find('.content-state button').exists()).toBe(true)
  })
})

describe('有資料時', () => {
  it('Portfolio 顯示作品與分類篩選', async () => {
    fixtures.result = {
      status: 'ok',
      items: [
        { id: 6, title: '師徒', category: '人物插畫', image_path: 'seed/works/character_ligh.webp', is_featured: true },
        { id: 7, title: '森林', category: '場景插畫', image_path: null }
      ]
    }
    const w = await mountAt(Portfolio)
    expect(w.text()).toContain('師徒')
    expect(w.find('img').attributes('src')).toBe('https://cdn.test/seed/works/character_ligh.webp')
    expect(w.findAll('.filter-btn').map((b) => b.text())).toEqual(['全部', '人物插畫', '場景插畫'])
    await w.findAll('.filter-btn')[2].trigger('click')
    expect(w.text()).not.toContain('師徒')
  })

  it('Store 只輸出 http(s) 購買連結', async () => {
    fixtures.result = {
      status: 'ok',
      items: [
        { id: 1, name: '貼紙', price: 80, buy_url: 'https://shopee.tw/x' },
        { id: 2, name: '壞連結', price: null, buy_url: 'javascript:alert(1)' }
      ]
    }
    const w = await mountAt(Store)
    const links = w.findAll('a[target="_blank"]')
    expect(links.length).toBe(1)
    expect(links[0].attributes('href')).toBe('https://shopee.tw/x')
    expect(links[0].attributes('rel')).toContain('noopener')
    expect(w.text()).toContain('即將開賣')
  })

  it('News 內文用純文字渲染，不執行 HTML', async () => {
    fixtures.result = {
      status: 'ok',
      items: [{ id: 1, title: '日誌', body: '<img src=x onerror=alert(1)>\n\n第二段', published_at: '2026-12-01T00:00:00Z', tags: [] }]
    }
    const w = await mountAt(News)
    await w.find('.post-card').trigger('click')
    expect(w.find('.modal-content img').exists()).toBe(false)
    expect(w.find('.modal-content').text()).toContain('<img src=x onerror=alert(1)>')
  })

  it('Links 顯示名片並略過不安全的連結', async () => {
    fixtures.result = {
      status: 'ok',
      items: [{ id: 1, name: '連璽臻', subtitle: '迷因烏鴉', links: [{ label: '履歷', url: 'https://lihi.cc/P1SXc' }, { label: '壞', url: 'javascript:x' }] }]
    }
    const w = await mountAt(Links)
    expect(w.text()).toContain('迷因烏鴉')
    expect(w.findAll('.social-button').length).toBe(1)
  })

  it('Home 布告欄空的時候顯示空狀態', async () => {
    const w = await mountAt(Home)
    expect(w.text()).toContain('告示板目前是空的')
    expect(w.find('.featured-works').exists()).toBe(false)
  })
})

describe('WorkDetail', () => {
  it('顯示作品資訊、授權與 YouTube（nocookie）', async () => {
    fixtures.work = {
      status: 'ok',
      item: {
        id: 6,
        title: '師徒',
        image_path: 'seed/works/character_ligh.webp',
        license_status: 'original',
        description: '離別也是另一種開始。',
        tags: ['原創'],
        gallery: [{ type: 'youtube', url: 'https://youtu.be/GoS0W3mMUUg', title: '過程' }]
      }
    }
    const w = await mountAt(WorkDetail, '/work/6', '/work/:id')
    expect(w.text()).toContain('師徒')
    expect(w.text()).toContain('原創')
    expect(w.find('iframe').attributes('src')).toBe('https://www.youtube-nocookie.com/embed/GoS0W3mMUUg')
  })

  it('找不到或未上架時顯示提示', async () => {
    fixtures.work = { status: 'notfound', item: null }
    const w = await mountAt(WorkDetail, '/work/1', '/work/:id')
    expect(w.text()).toContain('找不到這件作品')
  })
})

describe('Commission', () => {
  it('暫停中：不顯示表單', async () => {
    fixtures.commission = { status: 'ok', settings: { is_open: false, status_note: '年後再開', form_url: 'https://forms.gle/abc' }, prices: [] }
    const w = await mountAt(Commission)
    expect(w.text()).toContain('委託暫停中')
    expect(w.text()).toContain('年後再開')
    expect(w.find('a[href="https://forms.gle/abc"]').exists()).toBe(false)
  })

  it('開放中：顯示價目、表單按鈕與內嵌', async () => {
    fixtures.commission = {
      status: 'ok',
      settings: { is_open: true, form_url: 'https://docs.google.com/forms/d/e/XYZ/viewform', embed_form: true },
      prices: [{ id: 1, name: '頭像', price_min: 800, price_max: 1500 }]
    }
    const w = await mountAt(Commission)
    expect(w.text()).toContain('委託開放中')
    expect(w.text()).toContain('NT$ 800–1,500')
    expect(w.find('a.submit-btn').attributes('href')).toBe('https://docs.google.com/forms/d/e/XYZ/viewform')
    expect(w.find('iframe').attributes('src')).toBe('https://docs.google.com/forms/d/e/XYZ/viewform?embedded=true')
  })

  it('沒設定 Supabase：顯示暫停，不壞掉', async () => {
    fixtures.commission = { status: 'unconfigured', settings: null, prices: [] }
    const w = await mountAt(Commission)
    expect(w.text()).toContain('委託暫停中')
    expect(w.text()).toContain('價目整理中')
  })

  it('不再有 EmailJS 或舊信箱', async () => {
    fixtures.commission = { status: 'ok', settings: { is_open: true, form_url: 'https://forms.gle/abc' }, prices: [] }
    const w = await mountAt(Commission)
    expect(w.html()).not.toMatch(/emailjs|aol\.com/i)
  })
})
