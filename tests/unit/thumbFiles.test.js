// @vitest-environment node
import { it, expect } from 'vitest'
import { existsSync } from 'node:fs'
import ready from '../../frontend/src/services/thumbs.json'

it('清單上的縮圖檔都在', () => {
  for (const [path, widths] of Object.entries(ready)) {
    for (const w of widths) expect(existsSync(`frontend/public/thumbs/${path.replace(/\//g, '__').replace(/\.\w+$/, '')}-${w}.webp`), path).toBe(true)
  }
})
