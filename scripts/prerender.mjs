// 各頁寫進 HTML 的內容與結構化資料（JSON-LD）。
// 內容和畫面上的一樣，給不執行 JavaScript 的搜尋引擎、AI 與社群爬蟲讀；網頁啟動後會被 Vue 換掉。
import { createServer } from 'vite'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { SITE_URL, SITE_NAME, metaFor } from '../frontend/src/seo.js'

export const esc = (s) =>
  String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const safeHref = (u) => (/^https?:\/\//i.test(u || '') ? u : null)
const abs = (path) => SITE_URL + path.replace(/^\//, '')
const p = (t) => (t ? `<p>${esc(t)}</p>` : '')
const link = (url, text) => `<a href="${esc(url)}">${esc(text)}</a>`
const list = (items) => (items.length ? `<ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>` : '')

// 只留文字結構和連結，去掉裝飾用的圖、樣式與屬性
export function plainHtml(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(svg|canvas|button|script|style|nav)\b[\s\S]*?<\/\1>/g, '')
    .replace(/<(\/?)([a-z][a-z0-9-]*)\b([^>]*)>/g, (_, close, tag, attrs) => {
      if (!/^(h[1-6]|p|ul|ol|li|a|dl|dt|dd|strong|em|table|tr|td|th)$/.test(tag)) return ' '
      if (tag !== 'a' || close) return `<${close}${tag}>`
      const href = (attrs.match(/\shref="([^"]*)"/) || [])[1]
      return href ? `<a href="${href}">` : '<a>'
    })
    .replace(/\s+/g, ' ')
    .replace(/<p>\s*載入中…\s*<\/p>/g, '')
    .replace(/<(p|li|h\d|a)>\s*<\/\1>/g, '')
    .trim()
}

// 直接執行頁面元件取得內容，之後改頁面文字不必兩邊同步
export async function staticPages(names) {
  const server = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { disabled: true } })
  const out = {}
  try {
    for (const [name, file] of Object.entries(names)) {
      const { default: view } = await server.ssrLoadModule(`/frontend/src/views/${file}.vue`)
      const app = createSSRApp(view)
      app.component('RouterLink', { props: ['to'], setup: (props, { slots }) => () => h('a', { href: abs(props.to).replace(/\/?$/, '/') }, slots.default && slots.default()) })
      for (const d of ['foil', 'halftone', 'reveal']) app.directive(d, {})
      out[name] = plainHtml(await renderToString(app))
    }
  } finally {
    await server.close()
  }
  return out
}

const NAV = [['', '首頁'], ['portfolio/', '冒險相簿'], ['commission/', '委託鐵匠鋪'], ['terms/', '委託契約'], ['about/', '關於貓大'], ['news/', '冒險日誌'], ['board/', '告示板'], ['store/', '公會市集'], ['links/', '冒險者']]
export const navHtml = () => `<nav>${list(NAV.map(([u, t]) => link(abs(u), t)))}</nav>`

const priceText = (r) => {
  const n = (v) => Number(v).toLocaleString('en-US')
  if (r.price_min != null && r.price_max != null) return `NT$ ${n(r.price_min)}–${n(r.price_max)}`
  if (r.price_min != null) return `NT$ ${n(r.price_min)} 起`
  return r.note || ''
}
const workItem = (w) => `${link(abs(`work/${Number(w.id)}/`), w.title)}${p(w.description)}`

export function bodies(data, pages) {
  const head = (name, title) => `<h1>${esc(title)}</h1>${p(metaFor(name).description)}`
  return {
    home: `${head('home', 'RavBoss｜貓大的奇幻插畫與委託')}<h2>精選作品</h2>${list(data.works.filter((w) => w.is_featured).map(workItem))}${data.announcements.length ? `<h2>布告欄</h2>${list(data.announcements.map((a) => esc(a.title)))}` : ''}`,
    portfolio: `${head('portfolio', '冒險相簿 Portfolio')}${list(data.works.map(workItem))}`,
    commission: `${pages.commission || head('commission', '繪圖委託鐵匠鋪 Commission')}${list(data.prices.map((r) => esc(`${r.name}：${priceText(r)}`)))}`,
    about: pages.about || head('about', '關於貓大'),
    terms: pages.terms || head('terms', '契約卷軸'),
    links: `${head('links', '商會夥伴 Fellow Allies')}${data.partners.map((c) => `<h2>${esc(c.name)}</h2>${p(c.subtitle)}${p(c.tagline)}`).join('')}`,
    board: `${head('board', '布告總覽 Boards')}${data.announcements.map((a) => `<h2>${esc(a.title)}</h2>${p(a.summary || a.body)}`).join('')}`,
    news: `${head('news', '冒險日誌')}${data.posts.map((a) => `<h2>${esc(a.title)}</h2>${p(a.excerpt || a.summary)}`).join('')}`,
    store: `${head('store', '商鋪 Artifact Shop')}${(data.tools || []).map((t) => `<h2>${link(t.url, t.name)}</h2>${p(t.summary)}${list(t.features.map(esc))}${t.homepage ? `<p>${link(t.homepage, `${t.name} 官網`)}</p>` : ''}`).join('')}${data.products.map((a) => `<h2>${esc(a.name)}</h2>${p(a.description)}`).join('')}`
  }
}

export const workBody = (w) =>
  `<h1>${esc(w.title)}</h1>${w.image ? `<img src="${esc(w.image)}" alt="${esc(w.title)}">` : ''}${p(w.description)}${p(w.process)}${list([w.category, w.medium, w.dimensions, w.year && `${w.year} 年`].filter(Boolean).map(esc))}`

/* ---------- 結構化資料 ---------- */
const ARTIST = { '@id': `${SITE_URL}#artist` }
const jsonLd = (graph) => `<script type="application/ld+json" data-page>${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph.filter(Boolean) }).replace(/</g, '\\u003c')}</script>`

const crumbs = (...items) => ({
  '@type': 'BreadcrumbList',
  itemListElement: [['首頁', ''], ...items].map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(path) }))
})
const artist = (pages) => ({
  '@type': 'Person', ...ARTIST, name: '貓大', alternateName: ['烏鴉', 'RavBoss', 'Cat Boss'], url: abs('about/'), jobTitle: '插畫家',
  knowsAbout: ['奇幻插畫', '角色設定', '世界觀設計', '概念藝術'],
  // 社群帳號取自關於頁的「社群連結」
  sameAs: [...(pages.about || '').matchAll(/<a href="([^"]+)"/g)].map((m) => safeHref(m[1])).filter((u) => u && !u.startsWith(SITE_URL))
})
const site = { '@type': 'WebSite', '@id': `${SITE_URL}#site`, name: SITE_NAME, url: SITE_URL, inLanguage: 'zh-TW', publisher: ARTIST }

export function pageLd(name, data, pages) {
  const title = metaFor(name).title
  const page = (type, extra) => ({ '@type': type, url: abs(`${name}/`), name: title, description: metaFor(name).description, inLanguage: 'zh-TW', isPartOf: { '@id': site['@id'] }, ...extra })
  if (name === 'home') return jsonLd([site, artist(pages)])
  const trail = crumbs([title, `${name}/`])
  if (name === 'about') return jsonLd([page('ProfilePage', { mainEntity: ARTIST }), artist(pages), trail])
  if (name === 'portfolio') {
    return jsonLd([page('CollectionPage', { mainEntity: { '@type': 'ItemList', itemListElement: data.works.map((w, i) => ({ '@type': 'ListItem', position: i + 1, name: w.title, url: abs(`work/${Number(w.id)}/`) })) } }), trail])
  }
  if (name === 'commission') {
    const offers = data.prices.filter((r) => r.price_min != null).map((r) => ({
      '@type': 'Offer', itemOffered: { '@type': 'Service', name: r.name },
      priceSpecification: { '@type': 'PriceSpecification', priceCurrency: 'TWD', minPrice: Number(r.price_min), ...(r.price_max != null && { maxPrice: Number(r.price_max) }) }
    }))
    return jsonLd([page('WebPage'), { '@type': 'Service', name: '奇幻插畫與角色繪圖委託', serviceType: '繪圖委託', url: abs('commission/'), provider: ARTIST, ...(offers.length && { hasOfferCatalog: { '@type': 'OfferCatalog', name: '委託類型與價目', itemListElement: offers } }) }, artist(pages), trail])
  }
  if (name === 'store' && (data.tools || []).length) {
    const apps = data.tools.map((t, i) => ({
      '@type': 'ListItem', position: i + 1,
      item: { '@type': 'SoftwareApplication', name: t.name, description: t.summary, url: t.homepage || t.url, operatingSystem: t.platforms.join(', '), author: ARTIST, ...(t.image && { screenshot: t.image }) }
    }))
    return jsonLd([page('CollectionPage', { mainEntity: { '@type': 'ItemList', itemListElement: apps } }), artist(pages), trail])
  }
  return jsonLd([page('WebPage'), trail])
}

export const workLd = (w, pages) =>
  jsonLd([
    { '@type': 'VisualArtwork', name: w.title, url: abs(`work/${Number(w.id)}/`), creator: ARTIST, inLanguage: 'zh-TW', ...(w.image && { image: w.image }), ...(w.description && { description: w.description }), ...(w.category && { artform: w.category }), ...(w.medium && { artMedium: w.medium }), ...(w.year && { dateCreated: String(w.year) }), ...(w.tags && w.tags.length && { keywords: w.tags.join(', ') }) },
    artist(pages),
    crumbs(['冒險相簿 Portfolio', 'portfolio/'], [w.title, `work/${Number(w.id)}/`])
  ])
