// 貓大自製的工具：內容來自「貓大的零件開發鋪」的公開資料檔，那邊更新這裡就跟著變。
// 建置時也會存一份 tools.json，連不上零件鋪時改用那份。這個檔案建置腳本也會用，不能依賴瀏覽器。
export const PARTS_URL = 'https://catboss-parts.pages.dev/'
export const LUMINA_URL = 'https://lumina-craft.pages.dev/'
const SOURCE = 'https://raw.githubusercontent.com/catboss1995/catboss-parts/main/data/software.json'

const text = (v) => (typeof v === 'string' ? v.trim() : '')
const texts = (v) => (Array.isArray(v) ? v.map(text).filter(Boolean) : [])
// 只接受零件鋪自己的圖檔路徑
const asset = (path) => (/^assets\/[\w./-]+$/.test(path || '') && !path.includes('..') ? PARTS_URL + path : null)

export function toTools(data) {
  const list = Array.isArray(data && data.software) ? data.software : []
  return list
    .filter((s) => s && /^[a-z0-9-]+$/.test(s.id) && text(s.name))
    .map((s) => {
      const shot = Array.isArray(s.screenshots) ? s.screenshots[0] : null
      return {
        id: s.id,
        name: text(s.name),
        summary: text(s.summary),
        license: text(s.license),
        platforms: texts(s.platforms),
        features: texts(s.features).slice(0, 4),
        updated: /^\d{4}-\d{2}-\d{2}$/.test(s.updated) ? s.updated : null,
        icon: asset(s.icon),
        image: asset(shot && shot.src),
        thumb: asset(shot && text(shot.src).replace('screenshots/', 'screenshots/sm/')),
        caption: text(shot && shot.caption),
        url: `${PARTS_URL}software-${s.id}`,
        homepage: /^https:\/\//.test(s.homepage || '') ? s.homepage : null
      }
    })
}

async function readJson(url, ms) {
  const res = await fetch(url, { signal: AbortSignal.timeout(ms) })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

export const fetchTools = async (ms = 15000) => toTools(await readJson(SOURCE, ms))

export async function listTools(base = '/') {
  try {
    const tools = await fetchTools(5000)
    if (tools.length) return tools
  } catch { /* 改用建置時的備份 */ }
  try {
    const saved = await readJson(`${base}tools.json`, 5000)
    return Array.isArray(saved) ? saved : []
  } catch {
    return []
  }
}
