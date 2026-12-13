import { describe, it, expect } from 'vitest'
import * as c from '../../frontend/src/services/content'

describe('沒設定 Supabase 時', () => {
  it('所有讀取都回 unconfigured，不丟例外', async () => {
    for (const fn of [c.listWorks, c.listPosts, c.listProducts, c.listAnnouncements, c.listPartners]) {
      expect(await fn()).toEqual({ status: 'unconfigured', items: [] })
    }
    expect((await c.getWork(1)).status).toBe('unconfigured')
    expect((await c.getCommission()).status).toBe('unconfigured')
    expect(c.mediaUrl('seed/x.webp')).toBeNull()
  })
})
