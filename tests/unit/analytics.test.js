import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { installAnalytics, GA_ID } from '../../frontend/src/services/analytics.js'

function setup(hostname) {
  const scripts = []
  const win = {
    location: { hostname },
    document: { readyState: 'complete', createElement: () => ({}), head: { appendChild: (s) => scripts.push(s.src) } },
    setTimeout: (fn, ms) => setTimeout(fn, ms),
    addEventListener() {}
  }
  let go = () => {}
  installAnalytics({ afterEach: (fn) => { go = fn } }, win)
  return { win, scripts, visit: (admin) => go({ meta: admin ? { admin: true } : {} }) }
}

describe('網站統計', () => {
  beforeEach(() => { vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers() })

  it('正式網址只載入一次', () => {
    const { win, scripts, visit } = setup('ravboss.tw')
    visit(); visit()
    vi.runAllTimers()
    expect(scripts).toEqual([`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`])
    expect(win.dataLayer.map((a) => a[0])).toEqual(['js', 'config'])
  })

  it('本機與預覽網址不統計', () => {
    for (const host of ['localhost', 'ravboss-com.pages.dev', 'abc.ravboss-com.pages.dev']) {
      const { win, scripts, visit } = setup(host)
      visit()
      vi.runAllTimers()
      expect(scripts).toEqual([])
      expect(win.dataLayer).toBeUndefined()
    }
  })

  it('後台不統計，離開後台才開始', () => {
    const { win, scripts, visit } = setup('ravboss.tw')
    visit(true)
    vi.runAllTimers()
    expect(scripts).toEqual([])
    expect(win[`ga-disable-${GA_ID}`]).toBe(true)
    visit()
    vi.runAllTimers()
    expect(scripts).toHaveLength(1)
    expect(win[`ga-disable-${GA_ID}`]).toBe(false)
    visit(true)
    expect(win[`ga-disable-${GA_ID}`]).toBe(true)
  })
})
