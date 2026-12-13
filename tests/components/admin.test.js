import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountAt } from './helpers'

const s = vi.hoisted(() => ({
  configured: true,
  session: null,
  isAdmin: false,
  rows: [],
  calls: [],
  loginOk: false,
  passwordError: null
}))

vi.mock('../../frontend/src/lib/supabase', () => ({
  MEDIA_BUCKET: 'media',
  supabase: null,
  get isSupabaseConfigured() {
    return s.configured
  },
  get supabaseProblem() {
    return s.configured ? null : 'unconfigured'
  }
}))

vi.mock('../../frontend/src/services/admin', async (orig) => {
  const real = await orig()
  return {
    ...real,
    getSession: vi.fn(async () => s.session),
    onAuthChange: vi.fn(() => () => {}),
    checkIsAdmin: vi.fn(async () => s.isAdmin),
    sendMagicLink: vi.fn(async (email) => s.calls.push(['magic', email])),
    signInWithPassword: vi.fn(async (email, password) => {
      s.calls.push(['password-login', email, password])
      if (!s.loginOk) throw new Error(real.authErrorMessage({ code: 'invalid_credentials', status: 400 }, 'login'))
      s.session = { access_token: 't', user: { id: 'u1', email } }
      return s.session
    }),
    updatePassword: vi.fn(async (password) => {
      s.calls.push(['updatePassword', password])
      if (s.passwordError) throw new Error(real.authErrorMessage(s.passwordError, 'password'))
      return { id: 'u1' }
    }),
    signOut: vi.fn(async () => s.calls.push(['signOut'])),
    listAll: vi.fn(async (table) => (s.calls.push(['list', table]), s.rows)),
    updateFields: vi.fn(async (table, id, values) => {
      s.calls.push(['update', table, id, values])
      return { ...s.rows.find((r) => r.id === id), ...values }
    }),
    saveRow: vi.fn(async (table, row) => (s.calls.push(['save', table, row]), { id: 99, ...row })),
    deleteRow: vi.fn(async (table, id) => s.calls.push(['delete', table, id])),
    removeImages: vi.fn(async (paths) => (s.calls.push(['removeImages', paths]), null)),
    getCommissionSettings: vi.fn(async () => ({ id: 1, is_open: false, status_note: '', form_url: null, embed_form: false })),
    saveCommissionSettings: vi.fn(async (v) => (s.calls.push(['settings', v]), v))
  }
})

const AdminView = (await import('../../frontend/src/views/admin/AdminView.vue')).default
const mountAdmin = (path = '/admin') => mountAt(AdminView, path, '/admin/:section?')

beforeEach(() => {
  Object.assign(s, { configured: true, session: null, isAdmin: false, rows: [], calls: [], loginOk: false, passwordError: null })
})

describe('AdminView', () => {
  it('沒設定 Supabase 時顯示設定說明', async () => {
    s.configured = false
    const w = await mountAdmin()
    expect(w.text()).toContain('還沒連上 Supabase')
    expect(w.text()).toContain('docs/supabase-setup.md')
  })

  it('未登入：主要是信箱＋密碼登入，成功後進後台', async () => {
    s.isAdmin = true
    s.loginOk = true
    const w = await mountAdmin()
    expect(w.find('#admin-email').exists()).toBe(true)
    expect(w.find('#admin-password').attributes('type')).toBe('password')
    expect(w.find('#admin-password').attributes('autocomplete')).toBe('current-password')
    expect(w.find('button[type="submit"]').text()).toBe('登入')
    await w.find('#admin-email').setValue('owner@test.invalid')
    await w.find('#admin-password').setValue('placeholder-pass')
    await w.find('form').trigger('submit')
    await flushPromises()
    expect(s.calls).toContainEqual(['password-login', 'owner@test.invalid', 'placeholder-pass'])
    expect(w.text()).toContain('內容管理')
    expect(w.find('.admin-nav').exists()).toBe(true)
  })

  it('密碼登入失敗：中文訊息、不透露帳號是否存在', async () => {
    const w = await mountAdmin()
    await w.find('#admin-email').setValue('nobody@test.invalid')
    await w.find('#admin-password').setValue('wrong-pass')
    await w.find('form').trigger('submit')
    await flushPromises()
    const msg = w.find('.flash.error').text()
    expect(msg).toContain('信箱或密碼不正確')
    expect(msg).not.toMatch(/不存在|找不到|not found|invalid/i)
    expect(w.find('.admin-nav').exists()).toBe(false)
  })

  it('忘記密碼：小連結切到 magic link 備援，可以再切回密碼登入', async () => {
    const w = await mountAdmin()
    const forgot = w.findAll('button.link-button').find((b) => b.text() === '忘記密碼？寄登入連結給我')
    expect(forgot).toBeTruthy()
    await forgot.trigger('click')
    expect(w.find('input[type="password"]').exists()).toBe(false)
    await w.find('#admin-email-link').setValue('someone@test.invalid')
    await w.find('form').trigger('submit')
    await flushPromises()
    expect(s.calls).toContainEqual(['magic', 'someone@test.invalid'])
    expect(w.text()).toContain('登入連結已經寄出')
    await w.findAll('button.link-button').find((b) => b.text() === '← 改用密碼登入').trigger('click')
    expect(w.find('#admin-password').exists()).toBe(true)
  })

  it('登入了但不是管理員：顯示沒有權限，不載入資料', async () => {
    s.session = { access_token: 't', user: { id: 'u1', email: 'visitor@test.invalid' } }
    const w = await mountAdmin()
    expect(w.text()).toContain('沒有管理權限')
    expect(s.calls.some((c) => c[0] === 'list')).toBe(false)
  })

  it('管理員：顯示各區塊、列表、上下架與排序', async () => {
    s.session = { access_token: 't', user: { id: 'u1', email: 'owner@test.invalid' } }
    s.isAdmin = true
    s.rows = [
      { id: 1, title: '森林中的萊菲', license_status: 'pending', is_published: false, sort_order: 10, image_path: null },
      { id: 6, title: '師徒', license_status: 'original', is_published: true, sort_order: 20, image_path: null }
    ]
    const w = await mountAdmin('/admin/works')
    const tabs = w.findAll('.admin-tab').map((t) => t.text())
    expect(tabs).toEqual(['冒險相簿', '相簿分類', '冒險日誌', '公會市集', '布告總覽', '商會夥伴', '委託鐵匠鋪', '帳號設定'])
    expect(s.calls).toContainEqual(['list', 'works'])
    const items = w.findAll('.item')
    expect(items.length).toBe(2)

    // 授權確認中的作品不能上架
    const publishBtn = items[0].findAll('button').find((b) => b.text() === '上架')
    expect(publishBtn.attributes('disabled')).toBeDefined()

    // 下架
    await items[1].findAll('button').find((b) => b.text() === '下架').trigger('click')
    await flushPromises()
    expect(s.calls).toContainEqual(['update', 'works', 6, { is_published: false }])

    // 「師徒」上移 → 重新編號 sort_order
    await w.findAll('.item')[1].find('button[aria-label="師徒 上移"]').trigger('click')
    await flushPromises()
    expect(s.calls).toContainEqual(['update', 'works', 6, { sort_order: 10 }])
    expect(s.calls).toContainEqual(['update', 'works', 1, { sort_order: 20 }])
    expect(w.findAll('.item-title').map((t) => t.text())).toEqual(['師徒', '森林中的萊菲'])
  })

  it('新增作品：必填檢查、送出整理後的資料', async () => {
    s.session = { access_token: 't', user: { id: 'u1', email: 'owner@test.invalid' } }
    s.isAdmin = true
    const w = await mountAdmin('/admin/works')
    await w.find('.section-head .abtn.primary').trigger('click')
    await w.find('.editor form').trigger('submit')
    expect(w.find('.errors').text()).toContain('「標題」必填')

    await w.find('#f-title').setValue('新作品')
    await w.find('#f-tags').setValue('原創, 貓')
    await w.find('#f-year').setValue('2026')
    await w.find('.editor form').trigger('submit')
    await flushPromises()
    const save = s.calls.find((c) => c[0] === 'save')
    expect(save[1]).toBe('works')
    expect(save[2]).toMatchObject({ title: '新作品', tags: ['原創', '貓'], year: 2026, license_status: 'pending', is_published: false })
    expect(w.find('.editor').exists()).toBe(false)
    expect(w.text()).toContain('已儲存')
  })

  it('刪除要先確認', async () => {
    s.session = { access_token: 't', user: { id: 'u1', email: 'owner@test.invalid' } }
    s.isAdmin = true
    s.rows = [{ id: 3, name: '貼紙', is_published: true, sort_order: 10, image_path: 'products/a.webp' }]
    const w = await mountAdmin('/admin/products')
    window.confirm = vi.fn(() => false)
    await w.find('.abtn.danger').trigger('click')
    expect(s.calls.some((c) => c[0] === 'delete')).toBe(false)
    window.confirm = vi.fn(() => true)
    await w.find('.abtn.danger').trigger('click')
    await flushPromises()
    expect(s.calls).toContainEqual(['delete', 'products', 3])
    expect(s.calls).toContainEqual(['removeImages', ['products/a.webp']])
  })

  it('委託鐵匠鋪：開放前必須先填表單網址', async () => {
    s.session = { access_token: 't', user: { id: 'u1', email: 'owner@test.invalid' } }
    s.isAdmin = true
    const w = await mountAdmin('/admin/commission')
    expect(s.calls).toContainEqual(['list', 'commission_prices'])
    const form = w.find('.commission-admin form')
    await form.find('input[type="checkbox"]').setValue(true)
    await form.trigger('submit')
    expect(w.text()).toContain('請先填 Google 表單網址')
    await w.find('#cs-form').setValue('https://forms.gle/abc')
    await form.trigger('submit')
    await flushPromises()
    expect(s.calls.find((c) => c[0] === 'settings')[1]).toMatchObject({ is_open: true, form_url: 'https://forms.gle/abc' })
  })

  it('帳號設定：兩次密碼要一致、至少 8 碼，通過才呼叫 updateUser', async () => {
    s.session = { access_token: 't', user: { id: 'u1', email: 'owner@test.invalid' } }
    s.isAdmin = true
    const w = await mountAdmin('/admin/account')
    expect(w.text()).toContain('設定／變更密碼')
    expect(w.text()).toContain('owner@test.invalid')
    const form = w.find('.account-settings form')
    expect(w.find('#acc-new-password').attributes('autocomplete')).toBe('new-password')
    expect(w.find('#acc-confirm-password').attributes('autocomplete')).toBe('new-password')

    await w.find('#acc-new-password').setValue('short')
    await w.find('#acc-confirm-password').setValue('short')
    await form.trigger('submit')
    expect(w.find('.errors').text()).toContain('密碼至少要 8 個字元')

    await w.find('#acc-new-password').setValue('long-enough-1')
    await w.find('#acc-confirm-password').setValue('long-enough-2')
    await form.trigger('submit')
    expect(w.find('.errors').text()).toContain('兩次輸入的密碼不一樣')
    expect(s.calls.some((c) => c[0] === 'updatePassword')).toBe(false)

    await w.find('#acc-confirm-password').setValue('long-enough-1')
    await form.trigger('submit')
    await flushPromises()
    expect(s.calls).toContainEqual(['updatePassword', 'long-enough-1'])
    expect(w.find('.flash.ok').text()).toContain('密碼已更新')
    expect(w.find('#acc-new-password').element.value).toBe('')
    expect(w.find('#acc-confirm-password').element.value).toBe('')
  })

  it('帳號設定：Supabase 拒絕時顯示中文原因', async () => {
    s.session = { access_token: 't', user: { id: 'u1', email: 'owner@test.invalid' } }
    s.isAdmin = true
    s.passwordError = { code: 'same_password', status: 422, message: 'New password should be different from the old password.' }
    const w = await mountAdmin('/admin/account')
    await w.find('#acc-new-password').setValue('same-as-before')
    await w.find('#acc-confirm-password').setValue('same-as-before')
    await w.find('.account-settings form').trigger('submit')
    await flushPromises()
    expect(w.find('.flash.error').text()).toBe('新密碼不能和目前的密碼相同。')
  })
})
