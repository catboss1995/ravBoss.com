// 用 PGlite（WASM 版 Postgres）實際執行 migration 與 seed，驗證 RLS 權限。
// Supabase 特有的 auth / storage schema 由 supabase/tests/supabase-stub.sql 模擬。
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { PGlite } from '@electric-sql/pglite'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const root = join(__dirname, '..', '..')
const read = (p) => readFileSync(join(root, p), 'utf8')
const migrations = readdirSync(join(root, 'supabase/migrations'))
  .filter((f) => f.endsWith('.sql'))
  .sort()
  .map((f) => read(`supabase/migrations/${f}`))

const ADMIN_ID = '00000000-0000-0000-0000-00000000000a'
const UNCONFIRMED_ID = '00000000-0000-0000-0000-00000000000b'
const VISITOR_ID = '00000000-0000-0000-0000-00000000000c'
const META_ADMIN_ID = '00000000-0000-0000-0000-00000000000d'

let db

async function as(who, fn) {
  const claims = {
    anon: { role: 'anon' },
    admin: { role: 'authenticated', sub: ADMIN_ID, email: 'owner@test.invalid' },
    unconfirmed: { role: 'authenticated', sub: UNCONFIRMED_ID, email: 'late@test.invalid' },
    visitor: { role: 'authenticated', sub: VISITOR_ID, email: 'visitor@test.invalid' },
    metaAdmin: { role: 'authenticated', sub: META_ADMIN_ID, app_metadata: { role: 'admin' } }
  }[who]
  const role = claims.role
  await db.query(`select set_config('request.jwt.claims', $1, false)`, [JSON.stringify(claims)])
  await db.exec(`set role ${role}`)
  try {
    return await fn()
  } finally {
    await db.exec('reset role')
    await db.query(`select set_config('request.jwt.claims', '', false)`)
  }
}

const count = async (table) => (await db.query(`select count(*)::int as n from public.${table}`)).rows[0].n

beforeAll(async () => {
  db = new PGlite()
  await db.exec(read('supabase/tests/supabase-stub.sql'))
  // 執行兩次：migration 與 seed 都必須可以重複執行
  for (let i = 0; i < 2; i++) {
    for (const sql of migrations) await db.exec(sql)
    await db.exec(read('supabase/seed.sql'))
  }
  await db.exec(`
    insert into auth.users (id, email, email_confirmed_at) values
      ('${ADMIN_ID}', 'Owner@Test.invalid', now()),
      ('${UNCONFIRMED_ID}', 'late@test.invalid', null),
      ('${VISITOR_ID}', 'visitor@test.invalid', now()),
      ('${META_ADMIN_ID}', 'meta@test.invalid', now());
    insert into public.admin_emails (email) values ('owner@test.invalid'), ('late@test.invalid');
  `)
}, 60000)

afterAll(async () => {
  await db?.close()
})

describe('seed', () => {
  it('匯入作品、夥伴、價目，且沒有假文章／商品／公告', async () => {
    expect(await count('works')).toBe(9)
    expect(await count('partners')).toBe(6)
    expect(await count('commission_prices')).toBe(5)
    expect(await count('posts')).toBe(0)
    expect(await count('products')).toBe(0)
    expect(await count('announcements')).toBe(0)
  })

  it('授權未確認的作品都沒有上架', async () => {
    const { rows } = await db.query(
      `select count(*)::int as n from public.works where license_status = 'pending' and is_published`
    )
    expect(rows[0].n).toBe(0)
  })

  it('seed 與 migration 不含任何 email 位址', () => {
    const text = [read('supabase/seed.sql'), ...migrations].join('\n')
    expect(text).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/)
  })
})

describe('匿名訪客', () => {
  it('只讀得到已上架資料', async () => {
    await as('anon', async () => {
      const { rows } = await db.query('select title from public.works order by sort_order')
      expect(rows.map((r) => r.title)).toEqual(['師徒'])
      expect(await count('partners')).toBe(1)
      expect(await count('commission_prices')).toBe(5)
    })
  })

  it('讀得到委託設定', async () => {
    await as('anon', async () => {
      const { rows } = await db.query('select is_open from public.commission_settings')
      expect(rows).toEqual([{ is_open: false }])
    })
  })

  it('不能新增、修改、刪除', async () => {
    await as('anon', async () => {
      await expect(db.query(`insert into public.works (title) values ('x')`)).rejects.toThrow()
      await expect(db.query(`update public.works set title = 'x'`)).rejects.toThrow()
      await expect(db.query(`delete from public.works`)).rejects.toThrow()
      await expect(db.query(`update public.commission_settings set is_open = true`)).rejects.toThrow()
      await expect(
        db.query(`insert into storage.objects (bucket_id, name) values ('media', 'x.png')`)
      ).rejects.toThrow()
    })
    expect(await count('works')).toBe(9)
  })

  it('看不到管理員名單', async () => {
    await as('anon', async () => {
      await expect(db.query('select * from public.admin_emails')).rejects.toThrow(/permission denied/)
    })
  })

  it('每張 public 資料表都開了 RLS', async () => {
    const { rows } = await db.query(
      `select relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity`
    )
    expect(rows).toEqual([])
  })
})

describe('一般登入者（不在名單）', () => {
  it('跟匿名一樣只能讀已上架', async () => {
    await as('visitor', async () => {
      expect(await count('works')).toBe(1)
      expect(await count('admin_emails')).toBe(0)
    })
  })

  it('寫入被 RLS 擋下', async () => {
    await as('visitor', async () => {
      await expect(db.query(`insert into public.posts (title) values ('x')`)).rejects.toThrow(/row-level security/)
      const upd = await db.query(`update public.works set title = 'hacked'`)
      expect(upd.affectedRows).toBe(0)
      const del = await db.query(`delete from public.partners`)
      expect(del.affectedRows).toBe(0)
      const s = await db.query(`update public.commission_settings set is_open = true`)
      expect(s.affectedRows).toBe(0)
      await expect(
        db.query(`insert into storage.objects (bucket_id, name) values ('media', 'x.png')`)
      ).rejects.toThrow(/row-level security/)
      await expect(db.query(`insert into public.admin_emails (email) values ('visitor@test.invalid')`)).rejects.toThrow()
    })
    const { rows } = await db.query(`select count(*)::int as n from public.works where title = 'hacked'`)
    expect(rows[0].n).toBe(0)
  })

  it('信箱在名單但尚未驗證，不算管理員', async () => {
    await as('unconfirmed', async () => {
      expect(await count('works')).toBe(1)
      await expect(db.query(`insert into public.posts (title) values ('x')`)).rejects.toThrow(/row-level security/)
    })
  })
})

describe('管理員', () => {
  it('admin_emails 名單（不分大小寫）可讀寫全部資料', async () => {
    await as('admin', async () => {
      expect(await count('works')).toBe(9)
      const ins = await db.query(
        `insert into public.posts (title, body, is_published) values ('測試文章', '內容', true) returning id`
      )
      const id = ins.rows[0].id
      const upd = await db.query(`update public.posts set title = '改過' where id = $1`, [id])
      expect(upd.affectedRows).toBe(1)
      await db.query(`update public.commission_settings set is_open = true, form_url = 'https://forms.gle/abc'`)
      await db.query(`insert into storage.objects (bucket_id, name) values ('media', 'works/new.webp')`)
      const del = await db.query(`delete from public.posts where id = $1`, [id])
      expect(del.affectedRows).toBe(1)
      await db.query(`update public.commission_settings set is_open = false, form_url = null`)
    })
  })

  it('app_metadata.role = admin 也算管理員', async () => {
    await as('metaAdmin', async () => {
      expect(await count('works')).toBe(9)
      await db.query(`insert into public.products (name, price) values ('測試商品', 100)`)
      await db.query(`delete from public.products where name = '測試商品'`)
    })
  })

  it('授權未確認的作品不能上架', async () => {
    await as('admin', async () => {
      await expect(db.query(`update public.works set is_published = true where id = 1`)).rejects.toThrow(
        /works_publish_needs_license/
      )
    })
  })

  it('不能上傳到其他 bucket', async () => {
    await db.exec(`insert into storage.buckets (id, name) values ('other', 'other') on conflict do nothing`)
    await as('admin', async () => {
      await expect(
        db.query(`insert into storage.objects (bucket_id, name) values ('other', 'x.png')`)
      ).rejects.toThrow(/row-level security/)
    })
  })

  it('委託設定只能有一列', async () => {
    await expect(db.query(`insert into public.commission_settings (id) values (2)`)).rejects.toThrow()
  })

  it('外部連結必須是 http(s)', async () => {
    await as('admin', async () => {
      await expect(
        db.query(`insert into public.products (name, buy_url) values ('x', 'javascript:alert(1)')`)
      ).rejects.toThrow()
    })
  })
})

describe('Storage bucket', () => {
  it('media bucket 是公開的，且限制圖片格式', async () => {
    const { rows } = await db.query(`select public, allowed_mime_types from storage.buckets where id = 'media'`)
    expect(rows[0].public).toBe(true)
    expect(rows[0].allowed_mime_types).toContain('image/webp')
  })
})

describe('恢復原版設計的欄位與相簿分類（20261214000000）', () => {
  it('新增欄位存在，重跑不會出錯', async () => {
    const { rows } = await db.query(
      `select table_name, column_name from information_schema.columns
        where table_schema = 'public'
          and (table_name, column_name) in (('works','completed_on'),('works','duration'),('posts','is_featured'),
                                            ('partners','card_bg_path'),('announcements','reward'))`
    )
    expect(rows).toHaveLength(5)
  })

  it('預設帶入原版五個分類與分類圖', async () => {
    const { rows } = await db.query('select name, image_path from public.portfolio_categories order by sort_order')
    expect(rows.map((r) => r.name)).toEqual(['全部', '場景插畫', '人物插畫', '手繪', '隨筆/塗鴉/梗圖'])
    expect(rows[0].image_path).toBe(null) // 「全部」用網站內建圖
    expect(rows.slice(1).every((r) => r.image_path.startsWith('seed/works/'))).toBe(true)
  })

  it('匿名只讀得到上架的分類，不能寫入', async () => {
    await db.exec(`insert into public.portfolio_categories (name, is_published, sort_order) values ('草稿分類', false, 99)`)
    await as('anon', async () => {
      const { rows } = await db.query('select name from public.portfolio_categories')
      expect(rows.map((r) => r.name)).not.toContain('草稿分類')
      expect(rows).toHaveLength(5)
      await expect(db.query(`insert into public.portfolio_categories (name) values ('x')`)).rejects.toThrow()
      await expect(db.query(`update public.portfolio_categories set name = 'x'`)).rejects.toThrow()
      await expect(db.query(`delete from public.portfolio_categories`)).rejects.toThrow()
    })
    await as('visitor', async () => {
      await expect(db.query(`insert into public.portfolio_categories (name) values ('x')`)).rejects.toThrow(/row-level security/)
      expect((await db.query(`update public.portfolio_categories set name = 'x'`)).affectedRows).toBe(0)
    })
    await db.exec(`delete from public.portfolio_categories where name = '草稿分類'`)
  })

  it('管理員可以新增、修改、刪除分類', async () => {
    await as('admin', async () => {
      const ins = await db.query(`insert into public.portfolio_categories (name, sort_order) values ('測試分類', 60) returning id`)
      const id = ins.rows[0].id
      expect((await db.query(`update public.portfolio_categories set image_path = 'categories/x.webp' where id = $1`, [id])).affectedRows).toBe(1)
      expect((await db.query(`delete from public.portfolio_categories where id = $1`, [id])).affectedRows).toBe(1)
    })
  })
})
