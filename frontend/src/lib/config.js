// Supabase 連線設定。獨立一個檔案，公開頁不必為了讀網址而載入整套 supabase-js。
export const MEDIA_BUCKET = 'media'

// 擋下誤把 service_role／secret key 放進前端的情況：這種 key 會略過所有 RLS。
export function isSecretKey(key) {
  if (!key) return false
  if (key.startsWith('sb_secret_')) return true
  const parts = key.split('.')
  if (parts.length !== 3) return false
  try {
    const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const json = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4))
    return JSON.parse(json).role === 'service_role'
  } catch {
    return false
  }
}
