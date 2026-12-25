import { describe, it, expect, vi, beforeEach } from 'vitest'
import ready from '../../frontend/src/services/thumbs.json'
import { smallVersion, variantPaths } from '../../frontend/src/services/thumbs'

const s = vi.hoisted(() => ({ up: [], removed: [], fail: null }))
vi.mock('../../frontend/src/lib/supabase', () => ({
  MEDIA_BUCKET: 'media',
  supabase: { storage: { from: () => ({
    upload: async (path, body) => (s.up.push(path), { data: {}, error: s.fail && s.fail(path) ? { message: '失敗' } : null }),
    remove: async (paths) => (s.removed.push(...paths), { error: null })
  }) } }
}))
import { uploadImage, removeImages } from '../../frontend/src/services/admin'

const file = { type: 'image/png', size: 10 }
const two = async () => [{ type: 'image/webp' }, { type: 'image/webp' }]
beforeEach(() => { s.up = []; s.removed = []; s.fail = null; vi.spyOn(console, 'warn').mockImplementation(() => {}) })

describe('縮圖', () => {
  it('既有的圖用網站內的縮圖，沒有的用原圖', () => {
    expect(Object.keys(ready).length).toBeGreaterThan(5)
    expect(smallVersion('seed/works/c.webp', 640).local).toBe('thumbs/seed__works__c-640.webp')
    expect(smallVersion('seed/works/iyaya.webp', 1400)).toBe(null)
    expect(smallVersion('works/123-abc.png', 640)).toBe(null)
    expect(smallVersion(null, 640)).toBe(null)
  })
  it('上傳時一起存兩張縮圖，頁面找得到，刪除時一起刪', async () => {
    const path = await uploadImage(file, 'works', two)
    expect(path).toMatch(/^works\/\d+-[a-z0-9]+_s\.png$/)
    expect(s.up).toEqual([...variantPaths(path), path])
    expect(smallVersion(path, 640).stored).toBe(s.up[0])
    expect(smallVersion(path, 1400).stored).toBe(s.up[1])
    await removeImages([path, 'https://x.test/a.png', 'works/old.png'])
    expect(s.removed).toEqual([path, ...variantPaths(path), 'works/old.png'])
  })
  it('縮圖做不出來或傳失敗時，原圖照樣上傳且不留記號', async () => {
    expect(await uploadImage(file, 'works', async () => { throw new Error('x') })).not.toContain('_s.')
    expect(await uploadImage(file, 'works', async () => [])).not.toContain('_s.')
    s.fail = (p) => p.endsWith('.640.webp')
    expect(await uploadImage(file, 'works', two)).not.toContain('_s.')
  })
})
