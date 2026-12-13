// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { createSupabase, isSecretKey, isSupabaseConfigured } from '../../frontend/src/lib/supabase'

const jwt = (payload) =>
  ['eyJhbGciOiJIUzI1NiJ9', Buffer.from(JSON.stringify(payload)).toString('base64url'), 'sig'].join('.')

describe('lib/supabase', () => {
  it('沒設定環境變數時不建立 client（建置與公開頁照常運作）', () => {
    expect(isSupabaseConfigured).toBe(false)
    expect(createSupabase('', '')).toEqual({ client: null, problem: 'unconfigured' })
  })

  it('拒絕 service_role 與 secret key', () => {
    expect(isSecretKey(jwt({ role: 'service_role' }))).toBe(true)
    expect(isSecretKey('sb_secret_abc')).toBe(true)
    expect(createSupabase('https://x.supabase.co', jwt({ role: 'service_role' })).client).toBeNull()
  })

  it('接受 anon / publishable key', () => {
    expect(isSecretKey(jwt({ role: 'anon' }))).toBe(false)
    expect(isSecretKey('sb_publishable_abc')).toBe(false)
    const r = createSupabase('https://x.supabase.co', jwt({ role: 'anon' }))
    expect(r.client).not.toBeNull()
    expect(r.problem).toBeNull()
  })
})
