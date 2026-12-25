<template>
  <!-- 沒上傳頭像的夥伴：依序試對方網站的圖示，都抓不到才顯示名字第一個字 -->
  <img v-if="src" :key="src" class="site-icon" :src="src" :alt="`${name} 的網站圖示`" referrerpolicy="no-referrer" @error="i++" @load="check" />
  <span v-else aria-hidden="true">{{ name.slice(0, 1) }}</span>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { iconCandidates, ownSites } from '../services/siteIcon'

const props = defineProps({ name: { type: String, required: true }, urls: { type: Array, required: true } })
const found = ref(null)
const i = ref(0)
const list = computed(() => (found.value ? iconCandidates(props.urls, found.value) : []))
const src = computed(() => list.value[i.value])
// 有些網站找不到檔案時回 1×1 的空圖
const check = (e) => { if (e.target.naturalWidth === 1) i.value++ }

onMounted(async () => {
  if (!ownSites(props.urls).length) return
  try {
    const r = await fetch(`${import.meta.env.BASE_URL}site-icons.json`)
    found.value = r.ok ? await r.json() : {}
  } catch {
    found.value = {}
  }
})
</script>
