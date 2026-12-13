// Supabase 連線。網址與 anon key 由 Vite 環境變數提供（見 docs/supabase-setup.md）。
// 沒設定時 supabase 為 null，公開頁顯示「內容準備中」、後台顯示設定說明，建置照樣成功。
import { createClient } from '@supabase/supabase-js'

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

export function createSupabase(url, key, options = {}) {
  if (!url || !key) return { client: null, problem: 'unconfigured' }
  if (isSecretKey(key)) {
    console.error('[supabase] VITE_SUPABASE_ANON_KEY 是 service_role / secret key，不能放在前端。已停用連線。')
    return { client: null, problem: 'secret-key' }
  }
  const client = createClient(url, key, {
    auth: {
      flowType: 'pkce',
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true
    },
    ...options
  })
  return { client, problem: null }
}

const created = createSupabase(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY)

export const supabase = created.client
export const supabaseProblem = created.problem
export const isSupabaseConfigured = Boolean(supabase)
