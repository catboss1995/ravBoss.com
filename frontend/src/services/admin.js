// 後台用的 Supabase 操作。所有權限由資料庫 RLS 把關，前端這裡只是方便的包裝：
// 就算有人改前端程式，沒有管理員身分也寫不進資料庫。
import { supabase, MEDIA_BUCKET } from '../lib/supabase'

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

export async function uploadImage(file, folder) {
  const path = storagePathFor(file, folder)
  check(
    await need().storage.from(MEDIA_BUCKET).upload(path, file, {
      cacheControl: '31536000',
      contentType: file.type,
      upsert: false
    })
  )
  return path
}

// 刪除 Storage 裡的圖（外部網址不處理）。失敗不擋主要操作，回傳錯誤訊息讓畫面提示。
export async function removeImages(paths) {
  const own = [...new Set(paths.filter((p) => p && !/^https?:\/\//i.test(p)))]
  if (!own.length) return null
  const { error } = await need().storage.from(MEDIA_BUCKET).remove(own)
  return error ? error.message : null
}

// 一列資料用到的所有 Storage 圖片路徑
export function imagePathsOf(section, row) {
  const paths = []
  for (const f of section.fields) {
    if (f.type === 'image' && row[f.key]) paths.push(row[f.key])
    if (f.type === 'gallery' && Array.isArray(row[f.key])) {
      for (const g of row[f.key]) if (g.type === 'image' && g.url) paths.push(g.url)
    }
  }
  return paths
}
