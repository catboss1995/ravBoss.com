// @vitest-environment node
// 密碼登入／變更密碼：錯誤訊息、檢查規則，以及實際呼叫 supabase.auth 的參數
import { describe, it, expect, vi, beforeEach } from 'vitest'

const auth = vi.hoisted(() => ({
  signInWithPassword: vi.fn(),
  updateUser: vi.fn()
}))
vi.mock('../../frontend/src/lib/supabase', () => ({ MEDIA_BUCKET: 'media', supabase: { auth } }))

const { authErrorMessage, validateNewPassword, signInWithPassword, updatePassword, MIN_PASSWORD_LENGTH } = await import(
  '../../frontend/src/services/admin'
)

beforeEach(() => {
  auth.signInWithPassword.mockReset()
  auth.updateUser.mockReset()
})

describe('authErrorMessage', () => {
  const generic = authErrorMessage({ code: 'invalid_credentials', status: 400, message: 'Invalid login credentials' })

  it('登入失敗不論原因都是同一句，不透露帳號是否存在', () => {
    expect(generic).toContain('信箱或密碼不正確')
    for (const e of [
      { code: 'user_not_found', status: 400, message: 'User not found' },
      { code: 'email_not_confirmed', status: 400, message: 'Email not confirmed' },
      { code: 'user_banned', status: 400, message: 'User is banned' },
      { status: 500, message: 'Database error' }
    ]) {
      expect(authErrorMessage(e, 'login')).toBe(generic)
    }
  })

  it('次數過多與網路錯誤', () => {
    expect(authErrorMessage({ code: 'over_request_rate_limit', status: 429 })).toContain('嘗試次數太多')
    expect(authErrorMessage(new TypeError('Failed to fetch'))).toContain('連不上登入服務')
  })

  it('變更密碼的錯誤', () => {
    expect(authErrorMessage({ code: 'same_password' }, 'password')).toBe('新密碼不能和目前的密碼相同。')
    expect(authErrorMessage({ code: 'weak_password' }, 'password')).toContain('密碼強度不足')
    expect(authErrorMessage({ code: 'reauthentication_needed' }, 'password')).toContain('重新登入')
    expect(authErrorMessage({ status: 401, message: 'JWT expired' }, 'password')).toContain('登入已過期')
    expect(authErrorMessage({ status: 500, message: 'boom' }, 'password')).toBe('密碼更新失敗，請稍後再試。')
  })
})

describe('validateNewPassword', () => {
  it('至少 8 碼、兩次一致、不能前後空白、不超過 72', () => {
    expect(MIN_PASSWORD_LENGTH).toBe(8)
    expect(validateNewPassword('1234567', '1234567')).toEqual(['密碼至少要 8 個字元'])
    expect(validateNewPassword('12345678', '12345678')).toEqual([])
    expect(validateNewPassword('12345678', '12345679')).toEqual(['兩次輸入的密碼不一樣'])
    expect(validateNewPassword(' 12345678', ' 12345678')).toEqual(['密碼開頭或結尾不能有空白'])
    expect(validateNewPassword('a'.repeat(73), 'a'.repeat(73))).toEqual(['密碼最多 72 個字元'])
    expect(validateNewPassword('', '')).toEqual(['密碼至少要 8 個字元'])
  })
})

describe('supabase.auth 呼叫', () => {
  it('signInWithPassword：信箱去空白、回傳 session', async () => {
    auth.signInWithPassword.mockResolvedValue({ data: { session: { access_token: 't' } }, error: null })
    await expect(signInWithPassword('  owner@test.invalid ', 'placeholder-pass')).resolves.toEqual({ access_token: 't' })
    expect(auth.signInWithPassword).toHaveBeenCalledWith({ email: 'owner@test.invalid', password: 'placeholder-pass' })
  })

  it('signInWithPassword：錯誤轉成中文', async () => {
    auth.signInWithPassword.mockResolvedValue({ data: {}, error: { code: 'invalid_credentials', status: 400, message: 'Invalid login credentials' } })
    await expect(signInWithPassword('owner@test.invalid', 'x')).rejects.toThrow('信箱或密碼不正確')
  })

  it('updatePassword：呼叫 updateUser({ password })', async () => {
    auth.updateUser.mockResolvedValue({ data: { user: { id: 'u1' } }, error: null })
    await expect(updatePassword('placeholder-pass')).resolves.toEqual({ id: 'u1' })
    expect(auth.updateUser).toHaveBeenCalledWith({ password: 'placeholder-pass' })
    auth.updateUser.mockResolvedValue({ data: {}, error: { code: 'weak_password', status: 422, message: 'Password is too weak' } })
    await expect(updatePassword('placeholder-pass')).rejects.toThrow('密碼強度不足')
  })
})
