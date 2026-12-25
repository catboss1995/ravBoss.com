// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { webpSize } from '../../scripts/media-sizes.mjs'
import { plainHtml, bodies, workLd } from '../../scripts/prerender.mjs'

describe('讀 WebP 尺寸', () => {
  it('VP8X 與不認得的格式', () => {
    const b = Buffer.alloc(30)
    b.write('RIFF', 0, 'latin1'); b.write('WEBPVP8X', 8, 'latin1')
    b.writeUIntLE(1199, 24, 3); b.writeUIntLE(629, 27, 3)
    expect(webpSize(b)).toEqual([1200, 630])
    expect(webpSize(Buffer.from('not an image'))).toBe(null)
  })
})

describe('寫進 HTML 的內容', () => {
  it('去掉裝飾與屬性，保留文字結構和連結', () => {
    expect(plainHtml('<section class="a"><h2 id="x">標題</h2><svg><path d="M0"/></svg><p data-v-1>載入中…</p><a class="b" href="https://a.test/">連結</a><button>按</button></section>'))
      .toBe('<h2>標題</h2><a href="https://a.test/">連結</a>')
  })
  it('資料庫文字都會跳脫，不能插入標籤或提早結束 script', () => {
    const bad = '</script><img src=x onerror=alert(1)>'
    const w = { id: 1, title: bad, description: bad, is_featured: true }
    const data = { works: [w], partners: [{ name: bad }], announcements: [{ title: bad }], posts: [], products: [], prices: [{ name: bad, price_min: 1 }] }
    for (const html of Object.values(bodies(data, {}))) expect(html).not.toContain('<img')
    const ld = workLd(w, {})
    expect(ld.match(/<\/script>/g).length).toBe(1)
    expect(ld).not.toContain('<img')
  })
})
