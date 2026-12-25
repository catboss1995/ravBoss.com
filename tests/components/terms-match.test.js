import { describe, it, expect, vi } from 'vitest'
import { mount, flushPromises, RouterLinkStub } from '@vue/test-utils'
import { LICENSE } from '../../frontend/src/services/commissionTerms'

vi.mock('../../frontend/src/services/content', () => ({
  getCommission: async () => ({ status: 'ready', settings: null, prices: [] }),
  formatPriceRange: () => '',
  safeUrl: () => null
}))
import Terms from '../../frontend/src/views/Terms.vue'
import Commission from '../../frontend/src/views/Commission.vue'

describe('委託頁與契約頁的條件一致', () => {
  it('訂金 65%、免費修改 2 次、授權條款相同', async () => {
    for (const page of [Terms, Commission]) {
      const w = mount(page, { global: { stubs: { RouterLink: RouterLinkStub } } })
      await flushPromises()
      const text = w.text()
      expect(text).toMatch(/訂金 ?65%|65%訂金/)
      expect(text).toMatch(/2 ?次免費小改（換色、細節修改）/)
      expect(text).toMatch(/草稿階段(可大改 1 次|1次)，費用另外報價；完稿後不接受大改/)
      if (page === Terms) expect(text).toMatch(/2次免費小改\s*1次大改（另外報價）/)
      expect(text).not.toMatch(/訂金 ?50%|3 ?次免費|3次小改|著作權歸客戶/)
      for (const item of LICENSE.flatMap((g) => g.items)) expect(text).toContain(item)
      w.unmount()
    }
  })
})
