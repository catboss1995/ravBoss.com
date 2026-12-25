// 夥伴沒有上傳頭像時，用對方網站自己的圖示。瀏覽器端和建置腳本共用。
// 社群平台、短網址的圖示是平台的，不是夥伴的，所以略過。
const PLATFORMS = /(^|\.)(facebook\.com|fb\.com|instagram\.com|threads\.(com|net)|x\.com|twitter\.com|youtube\.com|youtu\.be|tiktok\.com|plurk\.com|pixiv\.net|line\.me|discord\.(gg|com)|linktr\.ee|portaly\.cc|lit\.link|lihi\d?\.(cc|com)|bit\.ly|reurl\.cc|forms\.gle|google\.com|shopee\.\w+|github\.com|medium\.com|notion\.site)$/i

export function ownSites(urls) {
  const seen = new Set()
  for (const raw of urls) {
    try {
      const u = new URL(raw)
      if (/^https?:$/.test(u.protocol) && !PLATFORMS.test(u.hostname)) seen.add(u.href)
    } catch { /* 不是網址就略過 */ }
  }
  return [...seen]
}

// 依序嘗試的圖示網址；found 是建置時從網頁讀到的 { 網頁網址: 圖示網址 }
export function iconCandidates(urls, found = {}) {
  const sites = ownSites(urls)
  return [...new Set([
    ...sites.map((s) => found[s]).filter(Boolean),
    ...sites.flatMap((s) => ['/apple-touch-icon.png', '/favicon.ico'].map((f) => new URL(f, s).href.replace(/^http:/, 'https:')))
  ])]
}

// 從網頁原始碼挑最適合當頭像的圖示：apple-touch-icon 和 SVG 優先，其次尺寸大的
export function pickIcon(html, pageUrl) {
  let best = null
  for (const [tag] of html.matchAll(/<link\b[^>]*>/gi)) {
    const attr = (n) => (tag.match(new RegExp(`\\s${n}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i')) || []).slice(1).find(Boolean) || ''
    const rel = attr('rel').toLowerCase()
    const href = attr('href')
    if (!/\bicon\b|apple-touch-icon/.test(rel) || /mask-icon/.test(rel) || !href || /^data:/i.test(href)) continue
    const score = /\.svg(\?|$)/i.test(href) ? 1000 : parseInt(attr('sizes')) || (rel.includes('apple') ? 180 : 16)
    if (best && best.score >= score) continue
    try {
      const url = new URL(href.replace(/&amp;/g, '&'), pageUrl)
      if (/^https?:$/.test(url.protocol)) best = { score, url: url.href.replace(/^http:/, 'https:') }
    } catch { /* 壞網址略過 */ }
  }
  return best && best.url
}
