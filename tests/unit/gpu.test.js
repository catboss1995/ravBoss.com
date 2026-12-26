import { describe, it, expect, vi, afterEach } from 'vitest'
import { hasFastGpu } from '../../frontend/src/motion/env.js'

describe('hasFastGpu', () => {
  afterEach(() => vi.restoreAllMocks())
  const stub = (fn) => vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(fn)

  it('只有軟體繪圖時回傳 false，改用靜態開場', () => {
    const get = stub(() => null)
    expect(hasFastGpu()).toBe(false)
    expect(get).toHaveBeenCalledWith('webgl2', { failIfMajorPerformanceCaveat: true })
  })
  it('有顯示卡時回傳 true，並釋放測試用的繪圖環境', () => {
    const loseContext = vi.fn()
    stub(() => ({ getExtension: () => ({ loseContext }), getParameter: () => 'ANGLE (NVIDIA GeForce RTX 4060)' }))
    expect(hasFastGpu()).toBe(true)
    expect(loseContext).toHaveBeenCalled()
  })
  it.each(['ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device))', 'llvmpipe (LLVM 15)', 'ANGLE (Microsoft Basic Render Driver)'])('%s 是軟體繪圖', (name) => {
    stub(() => ({ getExtension: () => null, getParameter: () => name }))
    expect(hasFastGpu()).toBe(false)
  })
  it('瀏覽器丟錯時當作沒有', () => {
    stub(() => { throw new Error('x') })
    expect(hasFastGpu()).toBe(false)
  })
})
