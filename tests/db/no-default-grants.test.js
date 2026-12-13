// 模擬 Supabase 新專案沒勾「Grant API access to new tables automatically」：
// public schema 的新表、sequence、函式都不會自動授權給 anon / authenticated。
// 驗證 migration 的明確 GRANT 足以讓網站與後台運作，且 RLS 照樣把關。
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { PGlite } from '@electric-sql/pglite'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const root = join(__dirname, '..', '..')
const read = (p) => readFileSync(join(root, p), 'utf8')
const migrationFiles = readdirSync(join(root, 'supabase/migrations'))
  .filter((f) => f.endsWith('.sql'))
  .sort()
const GRANTS_FILE = '20261213000100_explicit_grants.sql'

const ADMIN_ID = '00000000-0000-0000-0000-00000000000a'
const VISITOR_ID = '00000000-0000-0000-0000-00000000000c'
const CONTENT = ['works', 'posts', 'products', 'announcements', 'partners', 'commission_prices']

// 拿掉 stub 模擬的 Supabase 預設權限，並收回 PUBLIC 對新函式的預設 execute
const NO_DEFAULTS = `
  alter default privileges in schema public revoke all on tables from anon, authenticated, service_role;
  alter default privileges in schema public revoke all on sequences from anon, authenticated, service_role;
  alter default privileges in schema public revoke execute on functions from anon, authenticated, service_role, public;
`

// 把 public schema 裡所有授權收回，模擬「表已經建好、但完全沒有 API 權限」的舊專案
const STRIP_ALL = `
  revoke all on all tables in schema public from anon, authenticated;
  revoke all on all sequences in schema public from anon, authenticated;
  revoke execute on function public.is_admin() from anon, authenticated, public;
`

async function freshDb() {
  const db = new PGlite()
  await db.exec(read('supabase/tests/supabase-stub.sql'))
  await db.exec(NO_DEFAULTS)
  return db
}

async function seedUsers(db) {
  await db.exec(`
    insert into auth.users (id, email, email_confirmed_at) values
      ('${ADMIN_ID}', 'owner@test.invalid', now()),
      ('${VISITOR_ID}', 'visitor@test.invalid', now());
    insert into public.admin_emails (email) values ('owner@test.invalid');
  `)
}

function asRole(db) {
  return async (who, fn) => {
    const claims = {
      anon: { role: 'anon' },
      admin: { role: 'authenticated', sub: ADMIN_ID, email: 'owner@test.invalid' },
      visitor: { role: 'authenticated', sub: VISITOR_ID, email: 'visitor@test.invalid' }
    }[who]
    await db.query(`select set_config('request.jwt.claims', $1, false)`, [JSON.stringify(claims)])
    await db.exec(`set role ${claims.role}`)
    try {
      return await fn()
    } finally {
      await db.exec('reset role')
      await db.query(`select set_config('request.jwt.claims', '', false)`)
    }
  }
}

// 網站與後台實際會做的事
async function checkAppWorks(db) {
  const as = asRole(db)
  await as('anon', async () => {
    const works = await db.query('select title from public.works')
    expect(works.rows.map((r) => r.title)).toEqual(['師徒'])
    for (const t of CONTENT) await db.query(`select * from public.${t}`)
    expect((await db.query('select is_open from public.commission_settings')).rows).toHaveLength(1)
    expect((await db.query('select public.is_admin() as v')).rows[0].v).toBe(false)
    await expect(db.query(`insert into public.works (title) values ('x')`)).rejects.toThrow(/permission denied/)
    await expect(db.query('select * from public.admin_emails')).rejects.toThrow(/permission denied/)
  })
  await as('visitor', async () => {
    expect((await db.query('select count(*)::int as n from public.works')).rows[0].n).toBe(1)
    await expect(db.query(`insert into public.posts (title) values ('x')`)).rejects.toThrow(/row-level security/)
    expect((await db.query(`update public.works set title = 'hacked'`)).affectedRows).toBe(0)
  })
  await as('admin', async () => {
    expect((await db.query('select public.is_admin() as v')).rows[0].v).toBe(true)
    expect((await db.query('select count(*)::int as n from public.works')).rows[0].n).toBe(9)
    const titles = { works: 'title', posts: 'title', products: 'name', announcements: 'title', partners: 'name', commission_prices: 'name' }
    for (const t of CONTENT) {
      const col = titles[t]
      const { rows } = await db.query(`insert into public.${t} (${col}) values ('測試') returning id`)
      expect((await db.query(`update public.${t} set ${col} = '改過' where id = $1`, [rows[0].id])).affectedRows).toBe(1)
      expect((await db.query(`delete from public.${t} where id = $1`, [rows[0].id])).affectedRows).toBe(1)
    }
    expect((await db.query(`update public.commission_settings set status_note = 'ok'`)).affectedRows).toBe(1)
    expect((await db.query('select count(*)::int as n from public.admin_emails')).rows[0].n).toBe(1)
  })
}

describe('沒有自動授權的新專案', () => {
  let db
  beforeAll(async () => {
    db = await freshDb()
    for (const f of migrationFiles) await db.exec(read(`supabase/migrations/${f}`))
    await db.exec(read('supabase/seed.sql'))
    await seedUsers(db)
  }, 60000)
  afterAll(() => db?.close())

  it('前提成立：沒有預設權限', async () => {
    await db.exec('create table public.probe (id int)')
    const { rows } = await db.query(
      `select has_table_privilege('anon', 'public.probe', 'select') as anon_sel,
              has_table_privilege('authenticated', 'public.probe', 'insert') as auth_ins`
    )
    expect(rows[0]).toEqual({ anon_sel: false, auth_ins: false })
    await db.exec('drop table public.probe')
  })

  it('照跑 migration 後，網站與後台都能運作，RLS 照樣把關', async () => {
    await checkAppWorks(db)
  })
})

describe('已經跑過舊版 SQL、但表沒有任何 API 權限的專案', () => {
  let db
  beforeAll(async () => {
    db = await freshDb()
    for (const f of migrationFiles.filter((f) => f !== GRANTS_FILE)) await db.exec(read(`supabase/migrations/${f}`))
    await db.exec(read('supabase/seed.sql'))
    await seedUsers(db)
    await db.exec(STRIP_ALL)
  }, 60000)
  afterAll(() => db?.close())

  it('權限被收光時，匿名讀不到', async () => {
    await asRole(db)('anon', async () => {
      await expect(db.query('select * from public.works')).rejects.toThrow(/permission denied/)
    })
  })

  it('只要再貼 explicit_grants 那一段（貼兩次也沒關係）就恢復', async () => {
    await db.exec(read(`supabase/migrations/${GRANTS_FILE}`))
    await db.exec(read(`supabase/migrations/${GRANTS_FILE}`))
    await checkAppWorks(db)
  })
})

describe('文件', () => {
  it('docs/supabase-setup.md 裡給舊專案貼的 grant SQL 與 migration 一致', () => {
    const norm = (t) => t.replace(/^>\s?/gm, '').replace(/--.*$/gm, '').replace(/\s+/g, ' ').trim()
    const statements = norm(read(`supabase/migrations/${GRANTS_FILE}`))
      .split(';')
      .map((x) => x.trim())
      .filter(Boolean)
    const doc = norm(read('docs/supabase-setup.md'))
    for (const st of statements) expect(doc).toContain(st)
  })
})
