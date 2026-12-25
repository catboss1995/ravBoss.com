// Vite 外掛：建置時讀作品圖的寬高，讓網頁先保留位置、下方的圖捲到才載入（版面不會跳）。
// 只抓每張圖的前幾十個位元組。連不上或不認得的格式就略過，圖片照樣正常顯示。
import { loadEnv } from 'vite'

const ID = 'virtual:media-sizes'

export function webpSize(b) {
  if (b.length < 30 || b.toString('latin1', 0, 4) !== 'RIFF' || b.toString('latin1', 8, 12) !== 'WEBP') return null
  const kind = b.toString('latin1', 12, 16)
  if (kind === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1]
  if (kind === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]
  if (kind === 'VP8L') {
    const n = b.readUInt32LE(21)
    return [(n & 0x3fff) + 1, ((n >>> 14) & 0x3fff) + 1]
  }
  return null
}

async function load(env) {
  const base = env.VITE_SUPABASE_URL
  const key = env.VITE_SUPABASE_ANON_KEY
  const sizes = {}
  if (!base || !key) return sizes
  const res = await fetch(`${base}/rest/v1/works?select=image_path&is_published=eq.true`, { headers: { apikey: key }, signal: AbortSignal.timeout(15000) })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  await Promise.all((await res.json()).map(async ({ image_path: path }) => {
    if (!path || /^https?:/i.test(path)) return
    try {
      const url = `${base}/storage/v1/object/public/media/${path.split('/').map(encodeURIComponent).join('/')}`
      const r = await fetch(url, { headers: { range: 'bytes=0-63' }, signal: AbortSignal.timeout(15000) })
      const size = r.ok && webpSize(Buffer.from(await r.arrayBuffer()))
      if (size) sizes[path] = size
    } catch { /* 單張讀不到就略過 */ }
  }))
  return sizes
}

export default function mediaSizes() {
  let config
  return {
    name: 'media-sizes',
    configResolved(c) { config = c },
    resolveId: (id) => (id === ID ? `\0${ID}` : undefined),
    async load(id) {
      if (id !== `\0${ID}`) return undefined
      let sizes = {}
      if (config.command === 'build' && !process.env.VITEST) {
        try {
          sizes = await load({ ...loadEnv(config.mode, process.cwd(), 'VITE_'), ...process.env })
        } catch (e) {
          this.warn(`讀不到作品圖尺寸，略過（${e.message}）`)
        }
      }
      return `export default ${JSON.stringify(sizes)}`
    }
  }
}
