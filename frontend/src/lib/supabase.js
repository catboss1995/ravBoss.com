// Supabase 連線。網址與 anon key 由 Vite 環境變數提供（見 docs/supabase-setup.md）。
// 只有後台會載入這個檔案，公開頁用 lib/publicDb.js。
// 沒設定時 supabase 為 null，公開頁顯示「內容準備中」、後台顯示設定說明，建置照樣成功。
import { createClient } from '@supabase/supabase-js'
import { MEDIA_BUCKET, isSecretKey } from './config'

export { MEDIA_BUCKET, isSecretKey }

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
