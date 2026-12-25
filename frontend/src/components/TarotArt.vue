<template>
  <!-- 價目牌的牌面：用同一隻烏鴉的取景大小，直接看出頭像、半身、全身的差別 -->
  <svg class="tarot-art" viewBox="0 0 200 190" aria-hidden="true">
    <defs>
      <clipPath :id="uid"><path d="M10 186V84A90 80 0 0 1 190 84V186Z" /></clipPath>
    </defs>
    <g :clip-path="`url(#${uid})`">
      <path fill="#1b2a63" d="M0 0H200V190H0z" />
      <g stroke="#e2b96f" stroke-opacity=".5" stroke-width="1.2">
        <path v-for="i in 24" :key="i" :transform="`rotate(${i * 15} 100 82)`" :d="i % 2 ? 'M100 18V-40' : 'M100 22V8'" />
      </g>
      <circle cx="100" cy="82" r="56" fill="#f0c987" /><circle cx="100" cy="82" r="50" fill="none" stroke="#c98f4a" stroke-dasharray="1 5" stroke-width="2.4" stroke-linecap="round" />
      <path fill="#f3dba6" d="M28 60l2 7 7 2-7 2-2 7-2-7-7-2 7-2zM172 52l2.5 9 9 2.5-9 2.5-2.5 9-2.5-9-9-2.5 9-2.5zM44 30l1.5 5 5 1.5-5 1.5-1.5 5-1.5-5-5-1.5 5-1.5zM166 112l1.5 5 5 1.5-5 1.5-1.5 5-1.5-5-5-1.5 5-1.5z" />

      <template v-if="kind === 'scene'">
        <path fill="#0f1230" d="M52 190V128h8v-8h6v8h6v-8h6v8h6V84l14-26 14 26v26h8v-8h6v8h6v-8h6v8h8V90l10-20 10 20v100z" />
        <path fill="#f0a24e" d="M94 96a4 4 0 0 1 8 0v10h-8zM150 104a3 3 0 0 1 6 0v8h-6zM70 142a3 3 0 0 1 6 0v8h-6zM112 126a3 3 0 0 1 6 0v8h-6z" />
        <image :href="raven" x="35" y="80" width="46" height="47" />
        <path fill="none" stroke="#10122c" stroke-width="2.6" stroke-linecap="round" d="M124 42q6-7 11 0 6-7 11 0M146 58q4-5 8 0 4-5 8 0" />
      </template>
      <template v-else-if="kind === 'trade'">
        <image :href="raven" x="50" y="34" width="98" height="99" />
        <g stroke="#5a3a10" stroke-width="1.5"><g v-for="(c, i) in coins" :key="i" :transform="`translate(${c})`"><path fill="#b27b2c" d="M-20 0v9a20 7 0 0 0 40 0V0z" /><ellipse rx="20" ry="7" fill="#f3cf82" /></g></g>
      </template>
      <image v-else :href="raven" v-bind="crop" />

      <!-- 前景的雲：平塗加線 -->
      <g v-if="kind !== 'trade'" stroke-width="1.6">
        <path fill="#47599f" stroke="#8ea2e6" d="M-6 196v-22c8-14 24-12 28-2 8-14 30-12 32 4 8-6 18-2 20 6v14zM206 196v-34c-10-12-26-8-28 4-10-8-26-2-26 10-10-4-20 4-20 12v8z" />
        <path fill="#e9e2d2" stroke="#8d86a0" d="M-6 198v-10c10-10 22-6 26 0 10-8 26-4 28 10zM206 198v-14c-10-8-20-4-24 2-10-6-24 0-26 12z" />
      </g>
    </g>
    <path fill="none" stroke="#e2b96f" stroke-width="2" d="M10 186V84A90 80 0 0 1 190 84V186Z" />
    <path fill="none" stroke="#e2b96f" stroke-opacity=".6" d="M15 181V85A85 75.5 0 0 1 185 85V181Z" />
  </svg>
</template>

<script>
import raven from '../assets/raven-art.webp' // 貓大的原圖，去背

let n = 0
const CROPS = {
  head: { x: -60, y: 30, width: 290, height: 294 },
  half: { x: -2, y: 32, width: 186, height: 189 },
  full: { x: 35, y: 48, width: 126, height: 128 }
}
export default {
  name: 'TarotArt',
  props: { name: { type: String, default: '' } },
  data: () => ({ uid: `art-${++n}`, raven, coins: ['62 172', '62 162', '100 172', '100 160', '100 148', '100 136', '138 172', '138 163', '138 154'] }),
  computed: {
    kind() {
      const t = this.name
      if (/頭|大頭/.test(t)) return 'head'
      if (/半身|胸/.test(t)) return 'half'
      if (/商/.test(t)) return 'trade'
      if (/插畫|場景|背景/.test(t)) return 'scene'
      return 'full'
    },
    crop() { return CROPS[this.kind] }
  }
}
</script>

<style scoped>
.tarot-art { display: block; width: calc(100% + 24px); height: auto; margin: -6px -12px 4px; }
</style>
