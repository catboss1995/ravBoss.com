// 公開頁專用的唯讀連線：只有查詢功能（PostgREST），不含登入、即時訊息與檔案上傳，體積小很多。
// 後台仍用 lib/supabase.js 的完整 client。沒設定或誤放 secret key 時為 null。
import { PostgrestClient } from '@supabase/postgrest-js'
import { MEDIA_BUCKET, isSecretKey } from './config'

export function createPublicDb(url, key) {
  if (!url || !key || isSecretKey(key)) return null
  const base = url.replace(/\/+$/, '')
  // 新式 publishable key 不是 JWT，只能放 apikey 標頭
  const headers = key.startsWith('sb_') ? { apikey: key } : { apikey: key, Authorization: `Bearer ${key}` }
  const rest = new PostgrestClient(`${base}/rest/v1`, { headers })
  return {
    from: (table) => rest.from(table),
    publicUrl: (path) => `${base}/storage/v1/object/public/${MEDIA_BUCKET}/${path.split('/').map(encodeURIComponent).join('/')}`
  }
}

export const publicDb = createPublicDb(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY)
