// 中文字型只下載畫面上真的出現的字：整套要 1～3 MB，會把圖片擠到後面；只拿用到的字約幾十 KB。
// 換頁或資料載入後出現新的字，再補那幾個字。連不上時維持系統字型，字不會消失。
const DESKTOP = '(min-width: 769px)'
export const FAMILIES = {
  'Noto Serif TC': { css: 'Noto+Serif+TC:wght@600..700', weight: '600 700' },
  // 手機系統內建幾乎一樣的黑體，內文就不另外下載
  'Noto Sans TC': { css: 'Noto+Sans+TC:wght@400..700', weight: '400 700', media: DESKTOP }
}
const CHUNK = 250 // 一次要太多字網址會過長

export const unicodeRange = (chars) => chars.map((c) => `U+${c.codePointAt(0).toString(16)}`).join(',')

// 找出每種字型還缺哪些字；have 是 { 字型名稱: Set(已有的字) }
export function missingChars(root, have) {
  const need = Object.fromEntries(Object.keys(have).map((f) => [f, new Set()]))
  const names = Object.keys(have)
  const styles = new Map()
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const el = n.parentElement
    const chars = [...n.data].filter((c) => c.trim())
    if (!el || !chars.length || /^(SCRIPT|STYLE)$/.test(el.tagName)) continue
    if (names.every((f) => chars.every((c) => have[f].has(c)))) continue
    if (!styles.has(el)) styles.set(el, getComputedStyle(el).fontFamily)
    const family = names.find((f) => styles.get(el).includes(f))
    if (family) for (const c of chars) if (!have[family].has(c)) need[family].add(c)
  }
  return need
}

async function addChars(family, chars) {
  const { css, weight } = FAMILIES[family]
  const res = await fetch(`https://fonts.googleapis.com/css2?family=${css}&text=${encodeURIComponent(chars.join(''))}`)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const url = ((await res.text()).match(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/) || [])[1]
  if (!url) throw new Error('沒有字型網址')
  const face = new FontFace(family, `url(${url})`, { weight, unicodeRange: unicodeRange(chars), display: 'swap' })
  await face.load()
  document.fonts.add(face)
}

export function installWebfonts(root) {
  if (typeof FontFace === 'undefined' || !document.fonts || typeof MutationObserver === 'undefined') return
  const have = {}
  for (const [name, f] of Object.entries(FAMILIES)) if (!f.media || matchMedia(f.media).matches) have[name] = new Set()
  let timer = null
  let failures = 0
  const scan = () => {
    timer = null
    for (const [family, set] of Object.entries(missingChars(root, have))) {
      const chars = [...set]
      for (let i = 0; i < chars.length; i += CHUNK) {
        const part = chars.slice(i, i + CHUNK)
        part.forEach((c) => have[family].add(c))
        addChars(family, part).catch(() => {
          // 下次有新內容時再試，連續失敗就不再試
          if (++failures < 4) part.forEach((c) => have[family].delete(c))
        })
      }
    }
  }
  const later = () => { if (!timer) timer = setTimeout(scan, 80) }
  new MutationObserver((list) => {
    if (list.some((m) => m.type === 'characterData' || [...m.addedNodes].some((n) => n.textContent.trim()))) later()
  }).observe(root, { childList: true, characterData: true, subtree: true })
  later()
}
