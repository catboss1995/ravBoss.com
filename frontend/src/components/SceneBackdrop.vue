<template>
  <!-- 內頁背景：緩緩轉動的星盤、兩側的符文光帶、底部飄起的火星與符文 -->
  <div class="backdrop" aria-hidden="true">
    <svg class="orrery" viewBox="-300 -300 600 600">
      <g fill="none" stroke="currentColor">
        <g class="spin">
          <circle r="292" stroke-width="1" /><circle r="284" stroke-width="5" stroke-dasharray="1 13.87" />
          <path v-for="i in 4" :key="i" :transform="`rotate(${i * 22.5})`" d="M-190-190H190V190H-190z" stroke-width="1" />
        </g>
        <g class="spin back"><circle r="206" /><circle cy="-62" r="144" /><circle cy="-103" r="103" /><circle cy="-144" r="62" /><circle cy="-206" r="7" fill="currentColor" /><circle cy="82" r="5" fill="currentColor" /></g>
        <g class="spin fast"><path d="M0-120 22-22 120 0 22 22 0 120-22 22-120 0-22-22z" /><circle r="30" /></g>
      </g>
    </svg>
    <div v-for="side in ['left', 'right']" :key="side" :class="['strip', side]"><i></i></div>
    <EmberField :count="26" runes />
  </div>
</template>

<script>
import EmberField from './EmberField.vue'

export default {
  name: 'SceneBackdrop',
  components: { EmberField },
  mounted() {
    this.onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight
      this.$el.style.setProperty('--p', max > 0 ? Math.min(1, window.scrollY / max) : 0)
    }
    window.addEventListener('scroll', this.onScroll, { passive: true })
    this.raf = requestAnimationFrame(this.onScroll)
  },
  beforeUnmount() {
    cancelAnimationFrame(this.raf)
    window.removeEventListener('scroll', this.onScroll)
  }
}
</script>

<style scoped lang="scss">
.backdrop { position: fixed; z-index: -1; inset: 0; overflow: hidden; pointer-events: none; }

.orrery {
  position: absolute;
  top: 50%;
  left: 50%;
  width: min(1050px, 170vw);
  color: #ecc98a;
  opacity: .1;
  transform: translate(-50%, -50%);
}

$tile: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='48' height='240' fill='none' stroke='%238ff0ff' stroke-width='3' stroke-linejoin='round'%3E%3Cpath d='M3 0v240M45 0v240' stroke-width='1.5'/%3E%3Cpath d='M24 6 40 30 24 54 8 30zM24 20l7 10-7 10-7-10z'/%3E%3Cpath d='M10 66 38 94 10 122M38 66 28 76M20 84 10 94l10 10M28 112l10 10'/%3E%3Cpath d='M10 130l14 12 14-12M10 140l14 12 14-12' /%3E%3Cpath d='M18 166v36M18 168l12 9-12 9M18 186l13 16'/%3E%3Cpath d='M10 238l14-12 14 12M10 228l14-12 14 12'/%3E%3C/svg%3E");
// 編織繩結與符文，自己畫的可重複圖樣；亮的那層隨捲動位置移動
.strip {
  position: absolute;
  top: 0;
  bottom: 0;
  display: none;
  width: 48px;

  &.left { left: 14px; }
  &.right { right: 14px; }
}
.strip::before,
.strip i {
  content: "";
  position: absolute;
  inset: 0;
  background: $tile center top;
}
.strip::before { opacity: .14; }
.strip i {
  $at: calc(12% + var(--p, 0) * 76%);
  filter: drop-shadow(0 0 7px #35c8ff);
  -webkit-mask: linear-gradient(transparent calc(#{$at} - 26%), #000 $at, transparent calc(#{$at} + 26%));
  mask: linear-gradient(transparent calc(#{$at} - 26%), #000 $at, transparent calc(#{$at} + 26%));
}

@media (min-width: 1360px) { .strip { display: block; } }

@media (prefers-reduced-motion: no-preference) {
  .spin { animation: turn 160s linear infinite; }
  .back { animation-duration: 90s; animation-direction: reverse; }
  .fast { animation-duration: 60s; }
}
@keyframes turn { to { transform: rotate(360deg); } }
</style>
