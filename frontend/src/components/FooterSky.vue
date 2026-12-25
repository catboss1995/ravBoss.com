<template>
  <!-- 頁尾夜空：捲到底時，站主標誌裡的烏鴉頭和觸手從線刻雲浪後面升起 -->
  <div ref="sky" :class="['sky', { up }]" aria-hidden="true">
    <svg class="stars" viewBox="0 0 1200 220" preserveAspectRatio="xMidYMid slice">
      <path v-for="(s, i) in stars" :key="i" :style="{ animationDelay: `${(i * 0.7) % 5}s` }" :transform="`translate(${s[0]} ${s[1]})scale(${s[2]})`" d="M0-10 1.8-1.8 10 0 1.8 1.8 0 10-1.8 1.8-10 0-1.8-1.8z" />
    </svg>
    <svg class="moon" viewBox="-150 -150 300 300">
      <defs>
        <radialGradient id="moon-g" cx="36%" cy="32%" r="78%"><stop offset="0" stop-color="#ffe9b4" /><stop offset=".5" stop-color="#d9a552" /><stop offset="1" stop-color="#5d3b14" /></radialGradient>
              </defs>
      <g class="rays" stroke="#e2b96f" stroke-width="1.6" stroke-linecap="round"><path v-for="i in 32" :key="i" :transform="`rotate(${i * 11.25})`" :d="i % 4 === 0 ? 'M0-88V-110' : i % 2 ? 'M0-88V-95' : 'M0-88V-102'" /></g>
      <circle r="72" fill="url(#moon-g)" />
      <circle r="78" fill="none" stroke="#ffe2a0" stroke-opacity=".6" />
    </svg>
    <i class="cloud back"></i>
    <img v-for="k in 4" :key="k" :class="['arm', `arm-${k}`]" :src="k % 2 ? armA : armB" alt="" />
    <img class="head" src="../assets/raven-head.webp" alt="" width="307" height="300" />
    <i class="cloud"></i>
  </div>
</template>

<script>
import armA from '../assets/tentacle-a.svg'
import armB from '../assets/tentacle-b.svg'

export default {
  name: 'FooterSky',
  data: () => ({
    up: false,
    stars: [[60, 60, 1], [150, 130, 0.6], [235, 40, 0.8], [330, 105, 1.2], [420, 50, 0.6], [470, 140, 0.8], [735, 130, 0.7], [790, 45, 1.1], [880, 100, 0.7], [965, 38, 0.6], [1040, 125, 1.1], [1140, 62, 0.8]],
    armA,
    armB
  }),
  mounted() {
    this.io = new IntersectionObserver(([e]) => { this.up = e.isIntersecting }, { threshold: 0.35 })
    this.io.observe(this.$refs.sky)
  },
  beforeUnmount() { this.io.disconnect() }
}
</script>

<style scoped lang="scss">
.sky { position: relative; height: 360px; margin: -3rem -1.5rem 1.5rem; overflow: hidden; pointer-events: none; }
.stars { position: absolute; inset: 0; width: 100%; height: 100%; fill: #e2b96f; }
.moon {
  position: absolute;
  left: 50%;
  bottom: -94px;
  width: 520px;
  margin-left: -260px;
  opacity: .3;
  transform: translateY(190px);
  transition: transform 2.2s cubic-bezier(.2, .7, .2, 1), opacity 1.6s ease;
}
.up .moon { opacity: 1; transform: none; }

.head {
  position: absolute;
  bottom: 34px;
  left: 50%;
  width: 250px;
  height: auto;
  margin-left: -118px;
  transform: translateY(260px);
  transition: transform 1.9s .25s cubic-bezier(.2, .8, .2, 1);
}
.up .head { transform: none; }

// 觸手：底端埋在雲裡，升起後各自慢慢擺動
.arm {
  --flip: 1;
  position: absolute;
  bottom: 0;
  left: 50%;
  height: 230px;
  transform: translateY(105%) scaleX(var(--flip));
  transform-origin: 50% 100%;
  transition: transform 1.7s cubic-bezier(.2, .9, .25, 1);
}
.arm-1 { --flip: -1; margin-left: -330px; transition-delay: .45s; }
.arm-2 { margin-left: -430px; height: 190px; transition-delay: .7s; }
.arm-3 { margin-left: 160px; transition-delay: .55s; }
.arm-4 { --flip: -1; margin-left: 290px; height: 190px; transition-delay: .8s; }
.up .arm { transform: scaleX(var(--flip)); }
.cloud {
  position: absolute;
  inset: auto 0 -44px;
  height: 140px;
  background: url('../assets/cloudline.svg') 0 0 / auto 100% repeat-x;

  &.back { bottom: -18px; height: 110px; opacity: .45; }
}
@media (max-width: 768px) {
  .sky { height: 270px; }
  .moon { width: 400px; margin-left: -200px; bottom: -70px; }
  .head { width: 195px; margin-left: -92px; }
  .arm { height: 165px; }
  .arm-1 { margin-left: -205px; }
  .arm-2 { height: 125px; margin-left: -215px; }
  .arm-3 { margin-left: 88px; }
  .arm-4 { height: 125px; margin-left: 125px; }
  .cloud { height: 110px; &.back { height: 90px; } }
}
@media (prefers-reduced-motion: reduce) { .moon, .head, .arm { transition: none; } }
@media (prefers-reduced-motion: no-preference) {
  .up {
    .cloud { animation: drift 60s linear infinite; }
    .cloud.back { animation: drift-back 90s linear infinite reverse; }
    .rays { animation: spin 120s linear infinite; }
    .arm { animation: sway 7s 2.6s ease-in-out infinite; }
    .arm-2, .arm-3 { animation-duration: 9s; }
    .stars path { animation: twinkle 5s ease-in-out infinite; }
  }
}
@keyframes drift { to { background-position-x: -494px; } }
@keyframes drift-back { to { background-position-x: -388px; } }
@keyframes spin { to { transform: rotate(360deg); } }
@keyframes sway { 50% { transform: scaleX(var(--flip)) rotate(4deg) skewX(-3deg); } }
@keyframes twinkle { 50% { opacity: .25; } }
</style>
