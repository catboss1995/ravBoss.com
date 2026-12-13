// 把 supabase/seed/media/ 底下的初始圖片上傳到 Storage 的 media bucket（路徑 seed/…），
// 對應 supabase/seed.sql 裡的 image_path。只在主人自己的電腦執行一次。
//
// 用法（PowerShell）：
//   $env:SUPABASE_URL = "https://xxxx.supabase.co"
//   $env:SUPABASE_SERVICE_ROLE_KEY = "（Supabase → Project Settings → API Keys 的 service_role / secret key）"
//   npm run seed:media
//
// service_role key 會略過所有權限，只能放在自己電腦的環境變數，不要寫進檔案、不要 commit、
// 不要填進 GitHub 或任何 VITE_ 開頭的變數。
import { createClient } from '@supabase/supabase-js'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, extname } from 'node:path'

const url = process.env.SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) {
  console.error('請先設定 SUPABASE_URL 與 SUPABASE_SERVICE_ROLE_KEY 環境變數（說明見 docs/supabase-setup.md）')
  process.exit(1)
}

const TYPES = { '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png' }
const root = join(process.cwd(), 'supabase', 'seed', 'media')

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name)
    return statSync(p).isDirectory() ? walk(p) : [p]
  })
}

const supabase = createClient(url, key, { auth: { persistSession: false } })
let failed = 0
for (const file of walk(root)) {
  const type = TYPES[extname(file).toLowerCase()]
  if (!type) continue
  const path = `seed/${relative(root, file).split('\\').join('/')}`
  const { error } = await supabase.storage
    .from('media')
    .upload(path, readFileSync(file), { contentType: type, upsert: true, cacheControl: '31536000' })
  if (error) {
    failed++
    console.error(`✗ ${path}：${error.message}`)
  } else {
    console.log(`✓ ${path}`)
  }
}
if (failed) {
  console.error(`${failed} 個檔案上傳失敗`)
  process.exit(1)
}
console.log('完成。')
