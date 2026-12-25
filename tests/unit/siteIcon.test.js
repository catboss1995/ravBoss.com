import { describe, it, expect } from 'vitest'
import { ownSites, iconCandidates, pickIcon } from '../../frontend/src/services/siteIcon.js'

describe('夥伴網站圖示', () => {
  it('略過社群平台、短網址與壞網址', () => {
    expect(ownSites(['https://www.facebook.com/a', 'https://lihi.cc/x', 'javascript:x', '壞', 'https://a.test/p'])).toEqual(['https://a.test/p'])
  })
  it('名字只是結尾相似的網站不會被當成平台', () => {
    expect(ownSites(['https://netflix.com/'])).toEqual(['https://netflix.com/'])
  })
  it('先用網頁宣告的圖示，再試預設位置', () => {
    expect(iconCandidates(['https://a.test/p'], { 'https://a.test/p': 'https://a.test/i.svg' })).toEqual([
      'https://a.test/i.svg', 'https://a.test/apple-touch-icon.png', 'https://a.test/favicon.ico'
    ])
  })
  it('挑最大的圖示，相對路徑換成完整網址', () => {
    const html = `<link rel="shortcut icon" href="/f.ico"><link href='img/t.png' rel='apple-touch-icon'><link rel="icon" sizes="32x32" href="/32.png"><link rel="mask-icon" href="/m.svg">`
    expect(pickIcon(html, 'https://a.test/x/')).toBe('https://a.test/x/img/t.png')
    expect(pickIcon('<link rel="stylesheet" href="a.css">', 'https://a.test/')).toBe(null)
  })
})
