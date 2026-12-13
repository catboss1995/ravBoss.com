// 原版各頁的固定分類按鈕，加上資料裡實際出現、但不在清單上的分類（補在最後）
export function withDefaults(defaults, values) {
  const out = [...defaults]
  for (const v of values) if (v && !out.includes(v)) out.push(v)
  return out
}
