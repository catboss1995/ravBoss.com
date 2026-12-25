import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { installWebfonts, missingChars, unicodeRange } from '../../frontend/src/services/webfonts'

const SERIF = 'Noto Serif TC'
const settle = () => new Promise((r) => setTimeout(r, 130))
let root, faces
beforeEach(() => {
  document.body.innerHTML = `<div id="r"><h2 style="font-family:'${SERIF}'">冒險 冒</h2><p>內文</p><style>.樣{}</style></div>`
  root = document.getElementById('r')
  faces = []
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  vi.stubGlobal('FontFace', class { constructor(...a) { this.args = a } async load() {} })
  Object.defineProperty(document, 'fonts', { configurable: true, value: { add: (f) => faces.push(f) } })
})
afterEach(() => vi.unstubAllGlobals())

describe('中文字型只拿用到的字', () => {
  it('只收使用該字型的字，不重複', () => {
    expect([...missingChars(root, { [SERIF]: new Set(['險']) })[SERIF]]).toEqual(['冒'])
    expect(unicodeRange(['冒', '險'])).toBe('U+5192,U+96aa')
  })
  it('先拿畫面上的字，之後出現新字只補新的', async () => {
    const get = vi.fn(async () => ({ ok: true, text: async () => 'src: url(https://fonts.gstatic.com/l/font?kit=x)' }))
    vi.stubGlobal('fetch', get)
    installWebfonts(root)
    await settle()
    root.querySelector('h2').append('冒龍')
    await settle()
    const texts = get.mock.calls.map(([u]) => new URL(u).searchParams.get('text'))
    expect(texts).toEqual(['冒險', '龍'])
    expect(faces.length).toBe(2)
  })
  it('連不上時不出錯，也不會一直重試', async () => {
    const get = vi.fn(async () => { throw new Error('offline') })
    vi.stubGlobal('fetch', get)
    installWebfonts(root)
    for (let i = 0; i < 7; i++) { await settle(); root.append('x') }
    expect(faces.length).toBe(0)
    expect(get.mock.calls.length).toBeLessThanOrEqual(4)
  })
})
