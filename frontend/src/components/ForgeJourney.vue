<template>
  <section v-if="enabled" ref="section" class="forge is-3d" aria-label="捲動動畫：鐵條打成劍身、入爐、拼裝到附魔完成">
    <div ref="stage" class="forge-stage">
      <canvas ref="canvas" class="forge-canvas" aria-hidden="true"></canvas>

      <div class="forge-beat is-side" data-on="0,0,.09,.13">
        <p class="forge-kicker">RavBoss Forge</p>
        <h1>每一張圖，<br>都是打出來的</h1>
        <p>往下捲，看一把劍怎麼從一根鐵條誕生。</p>
      </div>
      <div class="forge-beat is-side" data-on=".14,.18,.25,.29">
        <p class="forge-kicker">Hammer &amp; Anvil</p>
        <h2>一槌一槌，<br>打出劍身</h2>
        <p>先抓大形，再慢慢收細節。</p>
      </div>
      <div class="forge-beat is-center" data-on=".4,.45,.53,.58">
        <p class="forge-kicker">Through the Fire</p>
        <h2>入爐千百次，才能成形</h2>
        <p>草稿、修改、上色，一槌都不能少。</p>
      </div>
      <div class="forge-beat is-side" data-on=".69,.73,.84,.88">
        <p class="forge-kicker">Assembly</p>
        <h2>護手、握柄、<br>劍首，一一裝上</h2>
        <p>每個零件都對準了，才算一把劍。</p>
      </div>
      <div class="forge-beat is-side" data-on=".9,.95,1,1">
        <p class="forge-kicker">Enchanted</p>
        <h2>劍已附魔，<br>等你來取</h2>
        <p>看看成品，或請鐵匠為你打造一件。</p>
        <div class="forge-actions">
          <router-link to="/portfolio" class="btn forge-main">翻閱冒險相簿</router-link>
          <router-link to="/commission" class="btn forge-ghost">委託鐵匠鋪</router-link>
        </div>
      </div>

      <button type="button" class="forge-skip" @click="skip">跳過動畫 ↓</button>
      <span class="forge-bar" aria-hidden="true"><i></i></span>
    </div>
  </section>

  <!-- 不支援 3D、省流量或減少動態時的靜態開場 -->
  <section v-else class="forge forge-static">
    <EmberField />
    <div class="static-inner">
      <p class="forge-kicker">RavBoss Forge</p>
      <h1>每一張圖，都是打出來的</h1>
      <p>貓大的奇幻插畫與委託。看看成品，或請鐵匠為你打造一件。</p>
      <div class="forge-actions">
        <router-link to="/portfolio" class="btn forge-main">翻閱冒險相簿</router-link>
        <router-link to="/commission" class="btn forge-ghost">委託鐵匠鋪</router-link>
      </div>
    </div>
  </section>
</template>

<script>
import { canRun3d, hasFastGpu } from '../motion/env'
import EmberField from './EmberField.vue'

// 等頁面載完且瀏覽器有空，文字和按鈕才不會被 3D 準備工作卡住
const pageIdle = () =>
  new Promise((resolve) => {
    const idle = () => (window.requestIdleCallback ? requestIdleCallback(resolve, { timeout: 1500 }) : setTimeout(resolve, 200))
    if (document.readyState === 'complete') idle()
    else window.addEventListener('load', idle, { once: true })
  })

export default {
  name: 'ForgeJourney',
  components: { EmberField },
  data() {
    return { enabled: canRun3d() }
  },
  mounted() {
    if (!this.enabled) return
    // 3D 程式快捲到時才下載
    this.io = new IntersectionObserver(
      ([en]) => {
        if (!en.isIntersecting) return
        this.io.disconnect()
        pageIdle()
          .then(() => {
            if (this.gone) return null
            if (hasFastGpu()) return import('../motion/forgeScene')
            this.enabled = false
            return null
          })
          .then((mod) => {
            if (!mod || this.gone) return null
            const { createForgeScene } = mod
            return createForgeScene({
              section: this.$refs.section,
              stage: this.$refs.stage,
              canvas: this.$refs.canvas,
              onTooSlow: this.useStatic
            })
          })
          .then((destroy) => {
            if (this.gone) destroy && destroy()
            else this.destroy = destroy
          })
          .catch((err) => {
            console.warn('鍛造動畫停用：', err)
            this.enabled = false
          })
      },
      { rootMargin: '60% 0px' }
    )
    this.io.observe(this.$refs.section)
  },
  beforeUnmount() {
    this.gone = true
    if (this.io) this.io.disconnect()
    if (this.destroy) this.destroy()
  },
  methods: {
    // 已經捲進動畫就不換，免得畫面突然跳動
    useStatic() {
      if (this.gone || window.scrollY > window.innerHeight * 0.5) return
      if (this.destroy) this.destroy()
      this.destroy = null
      this.enabled = false
    },
    skip() {
      const nav = document.querySelector('.navbar')
      const bottom = this.$refs.section.getBoundingClientRect().bottom + window.scrollY
      window.scrollTo({ top: bottom - (nav ? nav.offsetHeight : 0), behavior: 'smooth' })
    }
  }
}
</script>

<style lang="scss" scoped>
.forge {
  position: relative;
  width: 100vw;
  margin: -20px 0 0 calc(50% - 50vw); // 往上貼齊導覽列

  &.is-3d { height: 600vh; }

  // 動畫結尾的夜藍慢慢退回工坊的暗棕，和下方內容接起來
  &.is-3d::after {
    content: "";
    position: absolute;
    top: 100%;
    right: 0;
    left: 0;
    height: 360px;
    pointer-events: none;
    background: linear-gradient(#090d1f, transparent);
  }
}

.forge-static {
  display: grid;
  place-items: center;
  min-height: 70vh;
  padding: 4rem 1.5rem;
  text-align: center;
  background:
    radial-gradient(ellipse at 50% 110%, rgba(255, 106, 26, .45), transparent 60%),
    #140d08;

  .static-inner { position: relative; }
  p { color: rgba(255, 255, 255, .8); }
  .forge-actions { justify-content: center; }
}

.forge h1,
.forge h2 {
  margin: .4rem 0 .9rem;
  color: #fff;
  font-family: var(--font-serif);
  font-size: clamp(2rem, 4.4vw, 3.6rem);
  font-weight: 700;
  line-height: 1.3;
  letter-spacing: .04em;
}

.forge .forge-kicker {
  color: #ffb060;
  font-family: var(--font-display);
  font-size: .95rem;
  letter-spacing: .28em;
  text-transform: uppercase;
}

.forge-stage {
  position: sticky;
  top: 0;
  height: 100vh;
  height: 100svh;
  overflow: hidden;
  color: #fff;
  background: #140d08;
}

.forge-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  transition: opacity .9s;
}

.forge-stage.is-ready .forge-canvas { opacity: 1; }

.forge-beat {
  position: absolute;
  z-index: 2;
  top: 50%;
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  text-shadow: 0 2px 24px rgba(10, 5, 2, .85);
  transform: translateY(calc(-50% + var(--y, 0px)));

  &:first-of-type:not([style]) { opacity: 1; visibility: visible; }
  &.is-on { pointer-events: auto; }


  p { color: rgba(255, 255, 255, .8); font-size: 1.05rem; }

}

.is-side {
  left: max(2rem, calc(50% - 560px));
  max-width: 480px;

  // 文字後方壓暗石牆
  &::before {
    content: "";
    position: absolute;
    z-index: -1;
    inset: -6rem -7rem;
    background: radial-gradient(ellipse closest-side, rgba(12, 7, 4, .72), transparent);
  }
}
.is-center {
  top: 78%;
  right: 0;
  left: 0;
  padding: 3.5rem 1.5rem;
  text-align: center;
  // 壓暗後方的火焰，字才看得清楚
  background: radial-gradient(ellipse 46% 50% at 50% 50%, rgba(12, 6, 3, .82), rgba(12, 6, 3, .55) 55%, transparent);
}

.forge .is-arcane .forge-kicker { color: #8fd0ff; }

.forge-actions { display: flex; flex-wrap: wrap; gap: 1rem; margin-top: 1.75rem; }
.forge-main { color: #1f1a15; background: linear-gradient(135deg, #d9bb83, var(--brass)); font-weight: 700; }
.forge-ghost { background: rgba(255, 255, 255, .08); border: 1px solid rgba(255, 255, 255, .5); }

.forge-skip {
  position: absolute;
  z-index: 3;
  right: 1.75rem;
  bottom: 1.5rem;
  padding: .5rem 1.1rem;
  color: #fff;
  font: inherit;
  font-size: .85rem;
  background: rgba(20, 13, 8, .55);
  border: 1px solid rgba(255, 255, 255, .3);
  border-radius: 999px;
  cursor: pointer;

  &:hover { background: rgba(168, 131, 74, .6); }
}

.forge-bar {
  position: absolute;
  z-index: 3;
  bottom: 2.3rem;
  left: 2rem;
  width: 150px;
  height: 3px;
  overflow: hidden;
  background: rgba(255, 255, 255, .18);
  border-radius: 3px;

  i {
    display: block;
    height: 100%;
    background: linear-gradient(90deg, #ff6a1a, #ffd27a 60%, #7cc6ff);
    transform: scaleX(0);
    transform-origin: left;
  }
}

@media (max-width: 768px) {
  .forge.is-3d { height: 500vh; }
  .is-side { top: auto; right: 1.5rem; bottom: 90px; left: 1.5rem; transform: translateY(var(--y, 0px)); }
  .forge-beat p { font-size: .95rem; }
  .forge-bar { left: 1.5rem; width: 90px; }
  .forge-skip { right: 1.25rem; }
  .forge-actions .btn { padding: .65rem 1.2rem; font-size: .92rem; }
}
</style>
