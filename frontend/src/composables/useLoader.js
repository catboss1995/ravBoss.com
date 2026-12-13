import { ref } from 'vue'

// 包一層載入狀態：status 先是 loading，完成後換成 loader 回傳的 status
export function useLoader(loader) {
  const status = ref('loading')
  const items = ref([])
  const result = ref(null)

  async function load(...args) {
    status.value = 'loading'
    const r = await loader(...args)
    result.value = r
    items.value = r.items || []
    status.value = r.status
    return r
  }

  return { status, items, result, load }
}
