// 後台用的 Supabase 操作。所有權限由資料庫 RLS 把關，前端這裡只是方便的包裝：
// 就算有人改前端程式，沒有管理員身分也寫不進資料庫。
import { supabase, MEDIA_BUCKET } from '../lib/supabase'
import { THUMB_WIDTHS, variantPaths } from './thumbs'

function need() {
  if (!supabase) throw new Error('尚未設定 Supabase（VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY）')
  return supabase
}

function check({ data, error }) {
  if (error) throw new Error(error.message || String(error))
  return data
}

// ---- 登入 ----

export function adminRedirectUrl() {
  return `${window.location.origin}${import.meta.env.BASE_URL}admin`
}

export async function sendMagicLink(email) {
  // shouldCreateUser: false → 只有已存在的帳號收得到登入信，陌生人不能用這個表單註冊
  check(
    await need().auth.signInWithOtp({
      email: email.trim(),
      options: { shouldCreateUser: false, emailRedirectTo: adminRedirectUrl() }
    })
  )
}

// ---- 密碼登入 ----

export const MIN_PASSWORD_LENGTH = 8
export const MAX_PASSWORD_LENGTH = 72 // Supabase（bcrypt）上限

// 把 Supabase Auth 的錯誤轉成中文；登入失敗一律同一句，不透露帳號是否存在、是否設過密碼
export function authErrorMessage(error, context = 'login') {
  const code = error?.code || ''
  const msg = String(error?.message || error || '')
  const status = error?.status
  if (code === 'over_request_rate_limit' || code === 'over_email_send_rate_limit' || status === 429 || /rate limit|too many/i.test(msg)) {
    return '嘗試次數太多，請過幾分鐘再試。'
  }
  if (/failed to fetch|network|timeout/i.test(msg)) return '連不上登入服務，請檢查網路後再試。'
  if (context === 'login') return '信箱或密碼不正確。如果還沒設定過密碼，請用下方的「忘記密碼？寄登入連結給我」登入。'
  if (context === 'password') {
    if (code === 'same_password' || /different from the old/i.test(msg)) return '新密碼不能和目前的密碼相同。'
    if (code === 'weak_password' || /weak|should be at least|characters/i.test(msg)) return '密碼強度不足，請改用更長、混合英數與符號的密碼。'
    if (code === 'reauthentication_needed' || /reauthenticat/i.test(msg)) return '為了安全，請先登出，再用登入連結重新登入後立刻變更密碼。'
    if (code === 'session_not_found' || code === 'session_expired' || status === 401 || status === 403) return '登入已過期，請重新登入後再試。'
    return '密碼更新失敗，請稍後再試。'
  }
  return '操作失敗，請稍後再試。'
}

export async function signInWithPassword(email, password) {
  let result
  try {
    result = await need().auth.signInWithPassword({ email: String(email || '').trim(), password })
  } catch (e) {
    throw new Error(authErrorMessage(e, 'login'))
  }
  if (result.error) throw new Error(authErrorMessage(result.error, 'login'))
  return result.data.session
}

// 回傳錯誤訊息陣列；空陣列代表可以送出
export function validateNewPassword(password, confirm) {
  const errors = []
  const p = String(password || '')
  if (p.length < MIN_PASSWORD_LENGTH) errors.push(`密碼至少要 ${MIN_PASSWORD_LENGTH} 個字元`)
  if (p.length > MAX_PASSWORD_LENGTH) errors.push(`密碼最多 ${MAX_PASSWORD_LENGTH} 個字元`)
  if (p && p.trim() !== p) errors.push('密碼開頭或結尾不能有空白')
  if (p !== String(confirm || '')) errors.push('兩次輸入的密碼不一樣')
  return errors
}

export async function updatePassword(password) {
  let result
  try {
    result = await need().auth.updateUser({ password })
  } catch (e) {
    throw new Error(authErrorMessage(e, 'password'))
  }
  if (result.error) throw new Error(authErrorMessage(result.error, 'password'))
  return result.data.user
}

export async function getSession() {
  return check(await need().auth.getSession()).session
}

export function onAuthChange(cb) {
  const { data } = need().auth.onAuthStateChange((_event, session) => cb(session))
  return () => data.subscription.unsubscribe()
}

export async function signOut() {
  check(await need().auth.signOut())
}

export async function checkIsAdmin() {
  return Boolean(check(await need().rpc('is_admin')))
}

// ---- 資料 CRUD ----

export async function listAll(table) {
  return check(
    await need().from(table).select('*').order('sort_order', { ascending: true }).order('id', { ascending: true })
  )
}

export async function saveRow(table, row) {
  const { id, created_at, updated_at, ...values } = row
  if (id) {
    return check(await need().from(table).update(values).eq('id', id).select().single())
  }
  return check(await need().from(table).insert(values).select().single())
}

export async function updateFields(table, id, values) {
  return check(await need().from(table).update(values).eq('id', id).select().single())
}

export async function deleteRow(table, id) {
  check(await need().from(table).delete().eq('id', id))
}

// 依目前陣列順序重新編號 sort_order（10, 20, 30…），回傳需要更新的列
export function orderChanges(rows) {
  return rows
    .map((r, i) => ({ id: r.id, sort_order: (i + 1) * 10, old: r.sort_order }))
    .filter((c) => c.sort_order !== c.old)
    .map(({ id, sort_order }) => ({ id, sort_order }))
}

export function moveItem(list, index, delta) {
  const target = index + delta
  if (target < 0 || target >= list.length) return list
  const copy = list.slice()
  const [item] = copy.splice(index, 1)
  copy.splice(target, 0, item)
  return copy
}

// ---- 委託設定（單列） ----

export async function getCommissionSettings() {
  return check(await need().from('commission_settings').select('*').eq('id', 1).maybeSingle())
}

export async function saveCommissionSettings(values) {
  const { is_open, status_note, form_url, embed_form } = values
  return check(
    await need()
      .from('commission_settings')
      .update({ is_open, status_note: status_note || null, form_url: form_url || null, embed_form })
      .eq('id', 1)
      .select()
      .single()
  )
}

// ---- 圖片 ----

const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/avif': 'avif' }
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024

export function storagePathFor(file, folder, now = Date.now(), rand = Math.random()) {
  const ext = EXT[file.type]
  if (!ext) throw new Error('只接受 JPG、PNG、WebP、GIF、AVIF 圖片')
  if (file.size > MAX_IMAGE_BYTES) throw new Error('圖片不能超過 10 MB')
  const safeFolder =
    String(folder || 'misc')
      .replace(/[^a-z0-9/_-]/gi, '')
      .split('/')
      .filter(Boolean)
      .join('/') || 'misc'
  return `${safeFolder}/${now}-${rand.toString(36).slice(2, 8)}.${ext}`
}

// 在瀏覽器裡把圖縮成列表用（640）和內頁用（1400）兩種寬度。動圖、或瀏覽器做不到時回空陣列
async function smallVersions(file) {
  if (file.type === 'image/gif' || typeof createImageBitmap !== 'function') return []
  const full = await createImageBitmap(file)
  const out = []
  for (const max of THUMB_WIDTHS) {
    const width = Math.min(max, full.width)
    const height = Math.max(1, Math.round((full.height * width) / full.width))
    const bitmap = await createImageBitmap(full, { resizeWidth: width, resizeHeight: height, resizeQuality: 'high' })
    const canvas = Object.assign(document.createElement('canvas'), { width, height })
    canvas.getContext('2d').drawImage(bitmap, 0, 0)
    bitmap.close()
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.85))
    if (!blob || blob.type !== 'image/webp') return []
    out.push(blob)
  }
  full.close()
  return out
}

// 縮圖先傳，兩張都成功才用帶 _s 記號的檔名；縮圖失敗不影響原圖上傳
export async function uploadImage(file, folder, shrink = smallVersions) {
  const plain = storagePathFor(file, folder)
  const bucket = need().storage.from(MEDIA_BUCKET)
  const put = async (path, body) =>
    check(await bucket.upload(path, body, { cacheControl: '31536000', contentType: body.type, upsert: false }))
  let path = plain
  const marked = plain.replace(/(\.\w+)$/, '_s$1')
  try {
    const small = await shrink(file)
    if (small.length) {
      await Promise.all(variantPaths(marked).map((p, i) => put(p, small[i])))
      path = marked
    }
  } catch (e) {
    console.warn('縮圖沒有產生，只上傳原圖：', e)
  }
  await put(path, file)
  return path
}

// 刪除 Storage 裡的圖（外部網址不處理）。失敗不擋主要操作，回傳錯誤訊息讓畫面提示。
export async function removeImages(paths) {
  const own = [...new Set(paths.filter((p) => p && !/^https?:\/\//i.test(p)))]
  if (!own.length) return null
  const { error } = await need().storage.from(MEDIA_BUCKET).remove(own.flatMap((p) => [p, ...variantPaths(p)]))
  return error ? error.message : null
}

// 一列資料用到的所有 Storage 圖片路徑
// section.keepFiles：這區的圖可能和其他資料共用（例如相簿分類直接沿用作品圖），刪除或換圖時不刪 Storage 檔
export function imagePathsOf(section, row) {
  const paths = []
  if (section.keepFiles) return paths
  for (const f of section.fields) {
    if (f.type === 'image' && row[f.key]) paths.push(row[f.key])
    if (f.type === 'gallery' && Array.isArray(row[f.key])) {
      for (const g of row[f.key]) if (g.type === 'image' && g.url) paths.push(g.url)
    }
  }
  return paths
}
